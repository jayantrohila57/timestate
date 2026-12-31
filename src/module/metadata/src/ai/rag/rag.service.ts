import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { RagExtractionResult, RagSearchInput } from "./rag.contracts.js";

import { createHash } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import { Worker } from "node:worker_threads";

import { fileKind, privateFilesRepository } from "@timestate/module-private-files";
import {
  AiPolicyError,
  type AiProvider,
  defaultAiProvider,
  isKnownFictionalFixtureHash,
  mockFixtureModeEnabled,
  resolveAiModels,
  resolveAiProvider,
} from "@timestate/packages-ai-provider";
import { getUserAiPreference } from "@timestate/packages-db";
import { setSafeSpanFields, withSafeSpan } from "@timestate/packages-logger";

import { ragExtractionResult, ragSearchInput, ragSearchResult } from "./rag.contracts.js";
import { chunksFromOcr } from "./rag.extract.js";
import { indexedCount, replaceRagIndex, searchRagIndex } from "./rag.repository.js";

type RagContext = Pick<TimestateRpcContext, "database" | "s3" | "objectStorage" | "ollama" | "env">;
type ProcessOptions = {
  ctx: RagContext;
  ownerId: string;
  fileId: string;
  workflowId: string;
  itemId: string;
  attemptId: string;
  password?: string;
  signal?: AbortSignal;
  assertCurrent?: () => Promise<boolean>;
  onStage?: (stage: "extracting" | "indexing") => Promise<void>;
  onSubstep?: (
    stage: "extracting" | "indexing",
    name: "extract_text" | "embed_chunks" | "save_index",
    status: "running" | "completed",
  ) => Promise<void>;
};
type ProcessResult =
  | { state: "completed"; counts: { chunks: number }; provider: AiProvider }
  | { state: "deferred"; reasonCode: "AI_RATE_LIMITED"; retryAfterSeconds: number }
  | { state: "blocked" | "failed"; reasonCode: string };
const maxBytes = 32 * 1024 * 1024;
const blocked = (reasonCode: string): ProcessResult => ({ state: "blocked", reasonCode });
const failed = (reasonCode: string): ProcessResult => ({ state: "failed", reasonCode });

function boundedExtract(
  kind: string,
  bytes: Uint8Array,
  signal?: AbortSignal,
  password?: string,
): Promise<RagExtractionResult> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./rag.worker.js", import.meta.url), {
      workerData: { kind, bytes, password },
      resourceLimits: { maxOldGenerationSizeMb: 384 },
    });
    let done = false;
    const finish = (result: RagExtractionResult) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      void worker.terminate();
      resolve(result);
    };
    const abort = () => finish({ state: "failed", reasonCode: "ATTEMPT_CANCELLED" });
    const timer = setTimeout(
      () => finish({ state: "failed", reasonCode: "PARSER_TIMEOUT" }),
      60_000,
    );
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
    worker.once("message", (data) => {
      const parsed = ragExtractionResult.safeParse(data);
      finish(
        parsed.success ? parsed.data : { state: "failed", reasonCode: "INVALID_PARSER_OUTPUT" },
      );
    });
    worker.once("error", () => finish({ state: "failed", reasonCode: "PARSER_FAILED" }));
    worker.once("exit", () => finish({ state: "failed", reasonCode: "PARSER_EXITED" }));
  });
}

const providerContext = (ctx: RagContext) => ({
  database: ctx.database.db,
  ollama: ctx.ollama,
  env: ctx.env,
});

export async function processDocumentRag(options: ProcessOptions): Promise<ProcessResult> {
  return withSafeSpan("document.process", { module: "metadata" }, async (span) => {
    const result = await processDocumentRagBody(options);
    setSafeSpanFields(span, {
      outcome: result.state,
      errorCode: result.state === "completed" ? undefined : result.reasonCode,
      count: result.state === "completed" ? result.counts.chunks : undefined,
    });
    return result;
  });
}
async function processDocumentRagBody(options: ProcessOptions): Promise<ProcessResult> {
  const { ctx, ownerId, fileId, signal } = options;
  const current = async () =>
    !signal?.aborted && (options.assertCurrent ? await options.assertCurrent() : true);
  try {
    if (!(await current())) return failed("ATTEMPT_CANCELLED");
    const row = await privateFilesRepository.findFile(ctx.database.db, ownerId, fileId);
    if (!row) return blocked("FILE_NOT_FOUND");
    const preference = await getUserAiPreference(
      ctx.database.db,
      ownerId,
      defaultAiProvider(ctx.env),
    );
    const modelKey = resolveAiModels(preference.provider, preference.modelSelections).modelKey;
    const count = await indexedCount(ctx.database.db, row, modelKey);
    if (count) {
      // Only a known fixture can qualify for standard-retention routing; even
      // on a cached index we verify the immutable source bytes again.
      const fixtureCandidate =
        mockFixtureModeEnabled(ctx.env) && isKnownFictionalFixtureHash(row.sha256Hex);
      const fixtureBytes = fixtureCandidate
        ? await ctx.objectStorage.getObjectBody(row.objectKey)
        : undefined;
      if (
        fixtureBytes &&
        (fixtureBytes.length !== row.sizeBytes ||
          createHash("sha256").update(fixtureBytes).digest("hex") !== row.sha256Hex)
      )
        return failed("SOURCE_HASH_MISMATCH");
      const provider = await resolveAiProvider(
        providerContext(ctx),
        ownerId,
        fixtureBytes ? { verifiedSourceBytes: fixtureBytes } : undefined,
      );
      if (provider.embeddingModelKey !== modelKey) return blocked("AI_PROVIDER_CHANGED");
      return { state: "completed", counts: { chunks: count }, provider };
    }
    if (row.sizeBytes > maxBytes) return blocked("DOCUMENT_LIMIT");
    const kind = fileKind(row.fileName);
    if (!kind) return blocked("UNSUPPORTED_PARSER");
    await options.onStage?.("extracting");
    const storage = ctx.objectStorage;
    const bytes = await storage.getObjectBody(row.objectKey);
    if (
      bytes.length !== row.sizeBytes ||
      createHash("sha256").update(bytes).digest("hex") !== row.sha256Hex
    )
      return failed("SOURCE_HASH_MISMATCH");
    await options.onSubstep?.("extracting", "extract_text", "running");
    const extracted = await withSafeSpan(
      "document.extract",
      { module: "metadata", bytes: bytes.length },
      async (span) => {
        const result = await boundedExtract(kind, bytes, signal, options.password);
        setSafeSpanFields(span, {
          outcome: result.state,
          errorCode:
            result.state === "blocked" || result.state === "failed" ? result.reasonCode : undefined,
        });
        return result;
      },
    );
    if (extracted.state === "blocked" || extracted.state === "failed") return extracted;
    const provider = await resolveAiProvider(providerContext(ctx), ownerId, {
      verifiedSourceBytes: bytes,
    });
    if (provider.embeddingModelKey !== modelKey) return blocked("AI_PROVIDER_CHANGED");
    const extractedChunks = [...extracted.chunks];
    if (extracted.state === "ocr_required") {
      if (!provider.visionAvailable) return blocked("OCR_REQUIRED");
      let nextOcrStart = 0;
      for (const image of extracted.images) {
        if (!(await current())) return failed("ATTEMPT_CANCELLED");
        if (provider.id !== "ollama" && nextOcrStart > Date.now())
          await pause(nextOcrStart - Date.now(), undefined, { signal });
        // Local same-attempt pacing avoids restarting multi-page extraction on its own sequential calls.
        nextOcrStart = Date.now() + 6250;
        const text = await withSafeSpan(
          "document.ocr",
          { module: "metadata", provider: provider.id },
          () =>
            provider.ocr({
              ...image,
              module: "upload",
              workflowId: options.workflowId,
              itemId: options.itemId,
              ...(signal ? { signal } : {}),
            }),
        );
        if (!text || text === "NO_USABLE_TEXT") return blocked("NO_USABLE_TEXT");
        const result = chunksFromOcr(text, image.page);
        if (result.state !== "completed") return failed("OCR_PROCESSING_FAILED");
        extractedChunks.push(...result.chunks);
        if (extractedChunks.length > 2000) return blocked("DOCUMENT_LIMIT");
      }
      extractedChunks.sort((a, b) => (a.page ?? 0) - (b.page ?? 0) || a.rowStart - b.rowStart);
    }
    await options.onSubstep?.("extracting", "extract_text", "completed");
    await options.onStage?.("indexing");
    await options.onSubstep?.("indexing", "embed_chunks", "running");
    const chunks: Parameters<typeof replaceRagIndex>[2] = [];
    let nextEmbedStart = 0;
    for (let offset = 0; offset < extractedChunks.length; offset += 8) {
      if (!(await current())) return failed("ATTEMPT_CANCELLED");
      const batch = extractedChunks.slice(offset, offset + 8);
      if (provider.id !== "ollama" && nextEmbedStart > Date.now())
        await pause(nextEmbedStart - Date.now(), undefined, { signal });
      nextEmbedStart = Date.now() + 6250;
      const vectors = await withSafeSpan(
        "document.embed",
        { module: "metadata", provider: provider.id, count: batch.length },
        () =>
          provider.embed({
            texts: batch.map((chunk) => chunk.content),
            operation: "embedding.index",
            module: "upload",
            ...(signal ? { signal } : {}),
            workflowId: options.workflowId,
            itemId: options.itemId,
          }),
      );
      for (const [index, chunk] of batch.entries()) {
        const embedding = vectors[index];
        if (!embedding) return failed("INVALID_EMBEDDING");
        chunks.push({ ...chunk, embedding });
      }
    }
    await options.onSubstep?.("indexing", "embed_chunks", "completed");
    await options.onSubstep?.("indexing", "save_index", "running");
    const saved = await withSafeSpan("document.index", { module: "db", count: chunks.length }, () =>
      replaceRagIndex(ctx.database.db, row, chunks, current, modelKey),
    );
    if (saved) await options.onSubstep?.("indexing", "save_index", "completed");
    return saved
      ? { state: "completed", counts: { chunks: chunks.length }, provider }
      : failed("ATTEMPT_OR_SOURCE_CHANGED");
  } catch (err) {
    if (err instanceof AiPolicyError) {
      if (err.code === "AI_RATE_LIMITED")
        return {
          state: "deferred",
          reasonCode: err.code,
          retryAfterSeconds: err.retryAfterSeconds ?? 8,
        };
      return blocked(err.code);
    }
    return failed(signal?.aborted ? "ATTEMPT_CANCELLED" : "RAG_PROCESSING_FAILED");
  }
}

export async function searchDocumentRag(ctx: RagContext, ownerId: string, input: RagSearchInput) {
  return withSafeSpan("document.search", { module: "metadata" }, async () => {
    const query = ragSearchInput.parse(input);
    const provider = await resolveAiProvider(providerContext(ctx), ownerId);
    const [vector] = await provider.embed({
      texts: [query.query],
      operation: "embedding.search",
      module: "metadata",
    });
    if (!vector) throw new Error("EMBEDDING_UNAVAILABLE");
    return ragSearchResult
      .array()
      .parse(
        await searchRagIndex(
          ctx.database.db,
          ownerId,
          query.query,
          vector,
          query.limit,
          query.fileId,
          true,
          provider.embeddingModelKey,
        ),
      );
  });
}
