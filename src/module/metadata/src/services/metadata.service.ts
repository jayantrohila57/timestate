import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { randomUUID } from "node:crypto";
import { Worker } from "node:worker_threads";

import {
  type FileRow,
  fileKind,
  privateFilesRepository as repo,
} from "@timestate/module-private-files";
import { failed, success } from "@timestate/packages-errors";

import { metadataRepository } from "../repositories/metadata.repository.js";
import { type MetadataResult, metadataRecord, metadataResult } from "../schema/metadata.schema.js";

type Job = { ctx: TimestateRpcContext; row: FileRow; attemptId: string; kind: string };
const pending: Job[] = [];
let inFlight = 0;
const maxWorkers = 2;
const maxPending = 64;
const timeoutMs = 15_000;

export async function inspectBytes(kind: string, body: Uint8Array): Promise<MetadataResult> {
  return new Promise((resolve) => {
    let settled = false;
    const worker = new Worker(
      new URL("../core/private-files.metadata-worker.js", import.meta.url),
      {
        workerData: { kind, body },
        resourceLimits: { maxOldGenerationSizeMb: 384 },
      },
    );
    const finish = (result: MetadataResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      void worker.terminate();
      resolve(result);
    };
    const fail = (note: string): MetadataResult => ({
      status: "failed",
      details: { formatConfirmed: false, note },
    });
    const timer = setTimeout(
      () => finish(fail("Metadata inspection exceeded its time budget")),
      timeoutMs,
    );
    worker.once("message", (data) => {
      const parsed = metadataResult.safeParse(data);
      finish(parsed.success ? parsed.data : fail("Metadata parser returned invalid output"));
    });
    worker.once("error", (error: Error & { code?: string }) => {
      // Safe diagnostic only: never store exception text, paths, or document content.
      const code = error.code;
      let reason = error.name === "ReferenceError" ? "REFERENCE_ERROR" : "WORKER_ERROR";
      if (code && /^[A-Z_]{3,64}$/u.test(code)) reason = code;
      finish(fail(`Metadata worker failed (${reason})`));
    });
    worker.once("exit", () => finish(fail("Metadata worker exited")));
  });
}
async function run(job: Job) {
  const { ctx, row, kind, attemptId } = job;
  let result: MetadataResult;
  try {
    const storage = ctx.objectStorage;
    const bytes = await storage.getObjectBody(row.objectKey);
    result = await inspectBytes(kind, bytes);
  } catch {
    result = {
      status: "failed",
      details: {
        formatConfirmed: false,
        note: "Could not read private object for metadata inspection.",
      },
    };
  }
  await metadataRepository.finish(ctx.database.db, row.id, attemptId, result);
}
function drain() {
  while (pending.length && inFlight < maxWorkers) {
    const job = pending.shift();
    if (!job) break;
    inFlight++;
    void run(job)
      .catch((error: unknown) =>
        job.ctx.logger.warn({ err: error, fileId: job.row.id }, "metadata write failed"),
      )
      .finally(() => {
        inFlight--;
        drain();
      });
  }
}
async function metadataFor(ctx: TimestateRpcContext, row: FileRow) {
  const stored = await metadataRepository.get(ctx.database.db, row.id);
  return metadataRecord.parse({
    fileId: row.id,
    sha256Hex: row.sha256Hex,
    kind: fileKind(row.fileName) ?? null,
    status: stored?.status ?? "not_inspected",
    details: stored && stored.status !== "inspecting" ? stored.details : null,
    updatedAt: stored?.updatedAt.toISOString() ?? null,
  });
}
const notFound = () => failed("File not found", { code: "NOT_FOUND" });
export const privateFilesMetadataService = {
  async get(ctx: TimestateRpcContext, id: string) {
    const row = ctx.user ? await repo.findFile(ctx.database.db, ctx.user.id, id) : undefined;
    return row ? success(await metadataFor(ctx, row)) : notFound();
  },
  async inspect(ctx: TimestateRpcContext, id: string) {
    const row = ctx.user ? await repo.findFile(ctx.database.db, ctx.user.id, id) : undefined;
    if (!row) return notFound();
    const kind = fileKind(row.fileName);
    if (!kind) return failed("Unsupported document kind", { code: "VALIDATION_FAILED" });
    if (pending.length >= maxPending)
      return failed("Metadata queue is full; retry later", { code: "RATE_LIMITED" });
    const attemptId = randomUUID();
    const changed = await metadataRepository.begin(ctx.database.db, {
      fileId: id,
      sha256Hex: row.sha256Hex,
      kind,
      attemptId,
    });
    if (!changed.length) throw new Error("Metadata inspection state was not persisted");
    pending.push({ ctx, row, kind, attemptId });
    drain();
    return success(await metadataFor(ctx, row));
  },
};
