import type { PrivateFilesExecutor } from "@timestate/module-private-files";
import type { PgBoss } from "@timestate/packages-queue";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { WorkflowItemStatus, WorkflowStage } from "./import-workflow.schema.js";

import { randomUUID } from "node:crypto";

import { and, asc, eq, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";
import { z } from "zod";

import {
  applyAutomaticDocumentName,
  applyDocumentClassification,
  type ClassificationDecision,
  classifyIndexedDocument,
  inspectBytes,
  metadataRepository,
  processDocumentRag,
} from "@timestate/module-metadata";
import { fileKind, privateFilesRepository as files } from "@timestate/module-private-files";
import { sha256Hex } from "@timestate/packages-crypto";
import {
  fileUpload,
  importWorkflowBatch,
  importWorkflowItem,
  importWorkflowJournal,
} from "@timestate/packages-db";
import { failed, success } from "@timestate/packages-errors";
import { setSafeSpanFields, withQueueTrace, withSafeSpan } from "@timestate/packages-logger";
import { QueueClient } from "@timestate/packages-queue";

import { resolveDuplicateWorkflowClaim } from "./import-workflow.dedup.js";
import {
  type ImportQueueMessage,
  importGeneration,
  importQueueMessage,
  importQueuePayload,
  VERCEL_IMPORT_TOPIC,
} from "./import-workflow.dispatcher.js";
import { terminalWorkflowMetrics } from "./import-workflow.metrics.js";
import { type WorkflowItemRow, workflowRepo } from "./import-workflow.repository.js";
import { workflowNotice } from "./import-workflow.service.js";

export type WorkflowWorkerContext = Pick<
  TimestateRpcContext,
  "database" | "s3" | "objectStorage" | "ollama" | "logger" | "env"
>;
const QUEUE = "timestate.import.workflow";
const payloadSchema = z.object({ itemId: z.uuid() });
const leaseMs = 90_000;
const maxAttempts = 3;
const maxRateAttempts = 12;
class ImportQueueDelay extends Error {
  constructor(readonly afterSeconds: number) {
    super("Import is awaiting a retry");
  }
}
function leaseDelay(row: { leaseUntil: Date | null }) {
  return Math.min(
    3600,
    Math.max(1, Math.ceil(((row.leaseUntil?.getTime() ?? Date.now()) - Date.now()) / 1000)),
  );
}
export function rateRetrySeconds(attempt: number, requested: number, random = Math.random()) {
  const backoff = Math.min(300, 10 * 2 ** Math.max(0, attempt - 1));
  return Math.min(
    3600,
    Math.max(Math.ceil(requested), Math.ceil(backoff + random * Math.min(30, backoff / 2))),
  );
}

const renewAt = () => new Date(Date.now() + leaseMs);
const itemIdWhere = (item: WorkflowItemRow) =>
  and(
    eq(importWorkflowItem.ownerId, item.ownerId),
    eq(importWorkflowItem.id, item.id),
    eq(importWorkflowItem.status, "running"),
    eq(importWorkflowItem.runToken, item.runToken ?? ""),
  );

async function claim(
  ctx: WorkflowWorkerContext,
  itemId: string,
  passwordAttempt?: { ownerId: string; batchId: string },
  db: PrivateFilesExecutor = ctx.database.db,
  expected?: { ownerId: string; batchId: string; generation: number },
) {
  const predicate = passwordAttempt
    ? and(
        eq(importWorkflowItem.id, itemId),
        eq(importWorkflowItem.ownerId, passwordAttempt.ownerId),
        eq(importWorkflowItem.batchId, passwordAttempt.batchId),
        eq(importWorkflowItem.status, "needs_password"),
      )
    : and(
        eq(importWorkflowItem.id, itemId),
        eq(importWorkflowItem.status, "queued"),
        or(isNull(importWorkflowItem.leaseUntil), lte(importWorkflowItem.leaseUntil, new Date())),
        expected
          ? and(
              eq(importWorkflowItem.ownerId, expected.ownerId),
              eq(importWorkflowItem.batchId, expected.batchId),
              sql`${importWorkflowItem.attempts} - ${importWorkflowItem.consecutiveAttempts} = ${expected.generation}`,
            )
          : undefined,
      );
  const [row] = await db
    .update(importWorkflowItem)
    .set({
      status: "running",
      stage: passwordAttempt ? "extracting" : "verifying",
      runToken: randomUUID(),
      leaseUntil: renewAt(),
      attempts: sql`${importWorkflowItem.attempts}+1`,
      consecutiveAttempts: sql`${importWorkflowItem.consecutiveAttempts}+1`,
      reasonCode: passwordAttempt ? "PASSWORD_RESUME" : null,
      updatedAt: new Date(),
    })
    .where(predicate)
    .returning();
  if (row) await workflowNotice(db, row);
  return row;
}
async function current(ctx: WorkflowWorkerContext, item: WorkflowItemRow) {
  return Boolean(
    (
      await ctx.database.db
        .select({ id: importWorkflowItem.id })
        .from(importWorkflowItem)
        .where(itemIdWhere(item))
        .limit(1)
    )[0],
  );
}
async function setStage(ctx: WorkflowWorkerContext, item: WorkflowItemRow, stage: WorkflowStage) {
  const [changed] = await ctx.database.db
    .update(importWorkflowItem)
    .set({ stage, leaseUntil: renewAt(), updatedAt: new Date() })
    .where(itemIdWhere(item))
    .returning();
  if (!changed) throw new Error("Workflow attempt no longer current");
  await workflowNotice(ctx.database.db, changed);
}
async function finish(
  ctx: WorkflowWorkerContext,
  item: WorkflowItemRow,
  status: WorkflowItemStatus,
  reasonCode: string | null,
  chunkCount: number | null = null,
  classification?: ClassificationDecision,
) {
  const committed = await files.transaction(ctx.database, item.ownerId, async (tx) => {
    const [changed] = await tx
      .update(importWorkflowItem)
      .set({
        status,
        reasonCode,
        chunkCount,
        runToken: null,
        leaseUntil: null,
        updatedAt: new Date(),
      })
      .where(itemIdWhere(item))
      .returning();
    if (!changed) return false;
    if (classification && item.fileId) {
      const classifiedFileId = item.fileId;
      const startedAt = new Date();
      const [upload] = await tx
        .select({ folderId: fileUpload.folderId, deduplicated: fileUpload.deduplicated })
        .from(fileUpload)
        .where(and(eq(fileUpload.id, item.uploadId), eq(fileUpload.ownerId, item.ownerId)))
        .limit(1);
      const reason =
        classification.route && upload
          ? await withSafeSpan("document.organize", { module: "upload" }, () =>
              applyDocumentClassification(
                tx,
                item.ownerId,
                classifiedFileId,
                upload.deduplicated ? null : upload.folderId,
                classification,
              ),
            )
          : "FOLDER_REVIEW";
      if (status === "completed" && upload && !upload.deduplicated) {
        // Naming is optional display metadata. A savepoint keeps an otherwise
        // successful import intact if the naming step encounters a DB error.
        const fileId = item.fileId;
        try {
          await tx.transaction((namingTx) =>
            applyAutomaticDocumentName(namingTx, item.ownerId, fileId, classification),
          );
        } catch {
          // Neither filenames nor provider/SQL error text belong in logs.
          ctx.logger.warn(
            { workflowId: item.batchId, itemId: item.id },
            "Automatic file naming skipped",
          );
        }
      }
      await tx.insert(importWorkflowJournal).values({
        id: randomUUID(),
        ownerId: item.ownerId,
        batchId: item.batchId,
        itemId: item.id,
        attempt: item.attempts,
        attemptId: item.runToken,
        stage: "indexing",
        substep: "organize_file",
        status: reason === "FOLDER_ASSIGNED" ? "completed" : "skipped",
        reasonCode: reason,
        startedAt: classification.route ? startedAt : null,
        endedAt: new Date(),
        timestamp: startedAt,
      });
    }
    await workflowNotice(tx, changed);
    return true;
  });
  if (committed) {
    const fields = {
      module: "upload",
      stage: item.stage,
      outcome: status,
      errorCode: reasonCode ?? undefined,
      attempt: item.attempts,
      count: chunkCount ?? 0,
    };
    if (status === "failed") ctx.logger.error(fields, "import.processing_failed");
    else if (status === "needs_password" || status === "blocked")
      ctx.logger.warn(fields, "import.processing_attention");
    else ctx.logger.info(fields, "import.processing_finished");
    await terminalWorkflowMetrics(ctx, item, status, classification);
  }
}
/** A substep starts only after the authoritative current lease check, and closes on actual completion. */
async function substep(
  ctx: WorkflowWorkerContext,
  item: WorkflowItemRow,
  stage: WorkflowStage,
  name: string,
  status: "running" | "completed" | "skipped",
  reasonCode: string | null = null,
) {
  await files.transaction(ctx.database, item.ownerId, async (tx) => {
    const [row] = await tx
      .select({ id: importWorkflowItem.id })
      .from(importWorkflowItem)
      .where(itemIdWhere(item))
      .for("update");
    if (!row) throw new Error("Workflow attempt no longer current");
    const now = new Date();
    if (status === "running") {
      await tx.insert(importWorkflowJournal).values({
        id: randomUUID(),
        ownerId: item.ownerId,
        batchId: item.batchId,
        itemId: item.id,
        attempt: item.attempts,
        attemptId: item.runToken,
        stage,
        substep: name,
        status,
        startedAt: now,
        timestamp: now,
      });
    } else {
      await tx
        .update(importWorkflowJournal)
        .set({ status, reasonCode, endedAt: now })
        .where(
          and(
            eq(importWorkflowJournal.ownerId, item.ownerId),
            eq(importWorkflowJournal.itemId, item.id),
            eq(importWorkflowJournal.attemptId, item.runToken ?? ""),
            eq(importWorkflowJournal.stage, stage),
            eq(importWorkflowJournal.substep, name),
            eq(importWorkflowJournal.status, "running"),
          ),
        );
    }
  });
}

async function deferRateLimited(
  ctx: WorkflowWorkerContext,
  item: WorkflowItemRow,
  reasonCode: "AI_RATE_LIMITED" | "AI_RATE_LIMITED_CLASSIFICATION",
  requested: number,
  chunkCount: number | null = null,
) {
  const exhausted = item.consecutiveAttempts >= maxRateAttempts;
  const finalReason = exhausted
    ? chunkCount
      ? "AI_CLASSIFICATION_RETRIES_EXHAUSTED"
      : "AI_RATE_RETRIES_EXHAUSTED"
    : reasonCode;
  const committed = await files.transaction(ctx.database, item.ownerId, async (tx) => {
    const now = new Date();
    const [changed] = await tx
      .update(importWorkflowItem)
      .set({
        status: exhausted ? "failed" : "queued",
        reasonCode: finalReason,
        chunkCount,
        runToken: null,
        leaseUntil: exhausted
          ? null
          : new Date(now.getTime() + rateRetrySeconds(item.consecutiveAttempts, requested) * 1000),
        updatedAt: now,
      })
      .where(itemIdWhere(item))
      .returning();
    if (!changed) return false;
    await tx
      .update(importWorkflowJournal)
      .set({ status: "skipped", reasonCode: finalReason, endedAt: now })
      .where(
        and(
          eq(importWorkflowJournal.ownerId, item.ownerId),
          eq(importWorkflowJournal.itemId, item.id),
          eq(importWorkflowJournal.attemptId, item.runToken ?? ""),
          eq(importWorkflowJournal.status, "running"),
        ),
      );
    await workflowNotice(tx, changed);
    return true;
  });
  if (committed) {
    const fields = {
      module: "upload",
      stage: item.stage,
      outcome: exhausted ? "failed" : "deferred",
      errorCode: finalReason,
      attempt: item.attempts,
      retryAfterSeconds: requested,
    };
    if (exhausted) {
      ctx.logger.error(fields, "import.retry_exhausted");
      await terminalWorkflowMetrics(ctx, item, "failed");
    } else ctx.logger.warn(fields, "import.rate_limited");
  }
}
async function verifyMetadata(ctx: WorkflowWorkerContext, item: WorkflowItemRow) {
  if (!item.fileId) return { status: "failed" as const, reason: "FILE_NOT_FOUND" };
  const [upload] = await ctx.database.db
    .select({ status: fileUpload.status, fileId: fileUpload.fileId })
    .from(fileUpload)
    .where(and(eq(fileUpload.id, item.uploadId), eq(fileUpload.ownerId, item.ownerId)))
    .limit(1);
  if (upload?.status !== "completed" || upload.fileId !== item.fileId)
    return { status: "failed" as const, reason: "UPLOAD_SOURCE_MISMATCH" };
  const file = await files.findFile(ctx.database.db, item.ownerId, item.fileId);
  if (!file) return { status: "failed" as const, reason: "FILE_NOT_FOUND" };
  await substep(ctx, item, "verifying", "object_read_checksum", "running");
  const storage = ctx.objectStorage;
  const bytes = await storage.getObjectBody(file.objectKey);
  if (bytes.byteLength !== file.sizeBytes || sha256Hex(bytes) !== file.sha256Hex)
    return { status: "failed" as const, reason: "CHECKSUM_MISMATCH" };
  await substep(ctx, item, "verifying", "object_read_checksum", "completed");
  // A completed index is subsequently checked against source hash and current model.
  // Do not require an encrypted file password just to retry classification of indexed text.
  if (item.chunkCount && item.chunkCount > 0) return { status: "ready" as const };
  const kind = fileKind(file.fileName);
  if (!kind) return { status: "blocked" as const, reason: "UNSUPPORTED_FORMAT" };
  await setStage(ctx, item, "metadata");
  const attemptId = randomUUID();
  await metadataRepository.begin(ctx.database.db, {
    fileId: file.id,
    sha256Hex: file.sha256Hex,
    kind,
    attemptId,
  });
  await substep(ctx, item, "metadata", "inspect_document", "running");
  const result = await inspectBytes(kind, bytes);
  await metadataRepository.finish(ctx.database.db, file.id, attemptId, result);
  if (result.status === "password_required")
    return {
      status: kind === "pdf" ? ("needs_password" as const) : ("blocked" as const),
      reason: kind === "pdf" ? "PASSWORD_REQUIRED" : "POSSIBLY_ENCRYPTED_WORKBOOK",
    };
  if (result.status === "failed") return { status: "failed" as const, reason: "METADATA_FAILED" };
  if (result.status === "unsupported")
    return { status: "blocked" as const, reason: "UNSUPPORTED_FORMAT" };
  await substep(ctx, item, "metadata", "inspect_document", "completed");
  return { status: "ready" as const };
}
async function runClaimed(ctx: WorkflowWorkerContext, item: WorkflowItemRow, password?: string) {
  const abort = new AbortController();
  const heartbeat = setInterval(() => {
    void ctx.database.db
      .update(importWorkflowItem)
      .set({ leaseUntil: renewAt() })
      .where(itemIdWhere(item))
      .returning({ id: importWorkflowItem.id })
      .then((rows) => {
        if (!rows.length) abort.abort();
      })
      .catch(() => abort.abort());
  }, 15_000);
  try {
    if (password === undefined) {
      const verified = await withSafeSpan(
        "upload.verify_metadata",
        { module: "upload", attempt: item.attempts },
        async (span) => {
          const result = await verifyMetadata(ctx, item);
          setSafeSpanFields(span, {
            outcome: result.status,
            errorCode: result.status === "ready" ? undefined : result.reason,
          });
          return result;
        },
      );
      if (verified.status !== "ready") {
        await finish(ctx, item, verified.status, verified.reason);
        return;
      }
    }
    if (!(item.fileId && (await current(ctx, item)))) return;
    const outcome = await processDocumentRag({
      ctx,
      ownerId: item.ownerId,
      fileId: item.fileId,
      workflowId: item.batchId,
      itemId: item.id,
      attemptId: item.runToken ?? item.id,
      ...(password !== undefined ? { password } : {}),
      signal: abort.signal,
      assertCurrent: () => current(ctx, item),
      onStage: (stage) => setStage(ctx, item, stage),
      onSubstep: (stage, name, status) => substep(ctx, item, stage, name, status),
    });
    if (outcome.state === "deferred") {
      if (password !== undefined) await finish(ctx, item, "needs_password", "PASSWORD_REQUIRED");
      else await deferRateLimited(ctx, item, outcome.reasonCode, outcome.retryAfterSeconds);
      return;
    }
    const status =
      outcome.state === "blocked" &&
      ["PASSWORD_REQUIRED", "PASSWORD_INVALID"].includes(outcome.reasonCode ?? "")
        ? "needs_password"
        : outcome.state;
    let classification: ClassificationDecision | undefined;
    if (outcome.state === "completed" && (await current(ctx, item))) {
      await setStage(ctx, item, "indexing");
      await substep(ctx, item, "indexing", "classify_document", "running");
      classification = await classifyIndexedDocument({
        ctx,
        provider: outcome.provider,
        ownerId: item.ownerId,
        fileId: item.fileId,
        workflowId: item.batchId,
        itemId: item.id,
        signal: abort.signal,
      });
      await substep(
        ctx,
        item,
        "indexing",
        "classify_document",
        classification.route ? "completed" : "skipped",
        classification.reasonCode,
      );
      if (classification.reasonCode === "AI_RATE_LIMITED") {
        await deferRateLimited(
          ctx,
          item,
          "AI_RATE_LIMITED_CLASSIFICATION",
          classification.retryAfterSeconds ?? 8,
          outcome.counts.chunks,
        );
        return;
      }
      if (!classification.route && classification.reasonCode !== "CLASSIFICATION_REVIEW") {
        await finish(ctx, item, "blocked", classification.reasonCode, outcome.counts.chunks);
        return;
      }
    }
    await finish(
      ctx,
      item,
      status,
      outcome.state === "completed" ? null : outcome.reasonCode,
      outcome.state === "completed" ? outcome.counts.chunks : null,
      classification,
    );
  } catch {
    // No provider/parser error object is ever logged or exposed: it may contain document text or supplied secrets.
    await finish(ctx, item, "failed", "WORKFLOW_PROCESSING_FAILED");
  } finally {
    clearInterval(heartbeat);
    abort.abort();
  }
}

/** Owner-authorized password attempt is synchronous in memory. Password is never a DB field, queue payload, event or log. */
export async function resumeWorkflowPassword(
  ctx: TimestateRpcContext,
  batchId: string,
  itemId: string,
  password: string,
) {
  if (!ctx.user) return failed("Unauthorized", { code: "UNAUTHORIZED" });
  const batch = await workflowRepo.batch(ctx.database.db, ctx.user.id, batchId);
  if (!batch) return failed("Import workflow not found", { code: "NOT_FOUND" });
  const ownerId = ctx.user.id;
  const result = await files.transaction(ctx.database, ownerId, async (tx) => {
    const candidate = await workflowRepo.getItem(tx, ownerId, batchId, itemId);
    if (candidate?.status !== "needs_password") return { kind: "missing" as const };
    const dedup = await resolveDuplicateWorkflowClaim(tx, candidate, ctx.env);
    if (dedup.kind === "reuse") {
      await workflowNotice(tx, dedup.row);
      return dedup;
    }
    if (dedup.kind === "defer") return dedup;
    const row = await claim(ctx, itemId, { ownerId, batchId }, tx);
    return row ? { kind: "claimed" as const, row } : { kind: "missing" as const };
  });
  if (result.kind === "missing")
    return failed("This import is not awaiting a password", { code: "VALIDATION_FAILED" });
  if (result.kind === "defer")
    return failed("Matching file processing is underway; retry after it completes", {
      code: "VALIDATION_FAILED",
    });
  const row = result.row;
  if (result.kind === "claimed") await runClaimed(ctx, row, password);
  const latest = await workflowRepo.getItem(ctx.database.db, row.ownerId, batchId, itemId);
  if (latest?.status === "queued")
    await ctx.importWorkflowDispatcher?.([importQueueMessage(latest)]);
  const [record] = await workflowRepo.viewBatches(ctx.database.db, ctx.user.id, [batch]);
  if (!record) return failed("Import workflow not found", { code: "NOT_FOUND" });
  return success(record, "Password attempt processed; review workflow status");
}

/** Classify an opaque delivery against authoritative database state. */
export function importDeliveryDecision(
  row: Pick<
    WorkflowItemRow,
    "attempts" | "consecutiveAttempts" | "status" | "leaseUntil" | "reasonCode"
  >,
  generation: number,
  now = new Date(),
): "ack" | "defer" | "claim" | "recover" {
  if (importGeneration(row) !== generation) return "ack";
  if (row.status === "queued") return row.leaseUntil && row.leaseUntil > now ? "defer" : "claim";
  if (row.status !== "running" || row.reasonCode === "PASSWORD_RESUME") return "ack";
  return row.leaseUntil && row.leaseUntil >= now ? "defer" : "recover";
}

async function recoverExpiredLease(db: PrivateFilesExecutor, item: WorkflowItemRow) {
  const exhausted = item.consecutiveAttempts >= maxAttempts;
  const passwordLost = item.reasonCode === "PASSWORD_RESUME";
  const exhaustedStatus = exhausted ? "failed" : "queued";
  const status = passwordLost ? "needs_password" : exhaustedStatus;
  const exhaustedReason = exhausted ? "WORKER_RETRIES_EXHAUSTED" : null;
  const reasonCode = passwordLost ? "PASSWORD_REQUIRED" : exhaustedReason;
  const [changed] = await db
    .update(importWorkflowItem)
    .set({
      status,
      reasonCode,
      runToken: null,
      leaseUntil: null,
      updatedAt: new Date(),
    })
    .where(and(itemIdWhere(item), lt(importWorkflowItem.leaseUntil, new Date())))
    .returning();
  if (changed) await workflowNotice(db, changed);
  return changed;
}

/** No queue payload can authorize work: acquire the owner's transaction lock and re-read the item/batch. */
export async function consumeImportWorkflowMessage(
  ctx: WorkflowWorkerContext,
  payload: ImportQueueMessage,
) {
  return withQueueTrace(payload, async () => {
    const deferred = await withSafeSpan(
      "queue.consume",
      { module: "upload", queue: VERCEL_IMPORT_TOPIC },
      async (span) => {
        try {
          await consumeImportWorkflowBody(ctx, payload);
          setSafeSpanFields(span, { outcome: "ack" });
          return undefined;
        } catch (error) {
          if (error instanceof ImportQueueDelay) {
            setSafeSpanFields(span, { outcome: "deferred", retryAfterSeconds: error.afterSeconds });
            return error;
          }
          ctx.logger.error(
            { module: "upload", errorCode: "QUEUE_DELIVERY_FAILED" },
            "queue.consume_failed",
          );
          throw error;
        }
      },
    );
    if (deferred) throw deferred;
  });
}
async function consumeImportWorkflowBody(ctx: WorkflowWorkerContext, payload: ImportQueueMessage) {
  const db = ctx.database.db;
  const [candidate] = await db
    .select({ ownerId: importWorkflowItem.ownerId })
    .from(importWorkflowItem)
    .where(eq(importWorkflowItem.id, payload.itemId))
    .limit(1);
  if (!candidate) return;
  const item = await files.transaction(ctx.database, candidate.ownerId, async (tx) => {
    const [record] = await tx
      .select({ item: importWorkflowItem, batch: importWorkflowBatch })
      .from(importWorkflowItem)
      .innerJoin(
        importWorkflowBatch,
        and(
          eq(importWorkflowBatch.id, importWorkflowItem.batchId),
          eq(importWorkflowBatch.ownerId, candidate.ownerId),
        ),
      )
      .where(
        and(
          eq(importWorkflowItem.id, payload.itemId),
          eq(importWorkflowItem.ownerId, candidate.ownerId),
        ),
      )
      .limit(1);
    if (!record || (!record.batch.processingStartedAt && record.item.attempts === 0)) return;
    let row = record.item;
    const decision = importDeliveryDecision(row, payload.generation);
    if (decision === "ack") return;
    if (decision === "defer") throw new ImportQueueDelay(leaseDelay(row));
    if (decision === "recover") {
      const recovered = await recoverExpiredLease(tx, row);
      if (!recovered) throw new Error("Import lease changed; retry delivery");
      if (recovered.status !== "queued") return;
      row = recovered;
    }
    const dedup = await resolveDuplicateWorkflowClaim(tx, row, ctx.env);
    if (dedup.kind === "reuse") {
      await workflowNotice(tx, dedup.row);
      return;
    }
    if (dedup.kind === "defer") throw new ImportQueueDelay(20);
    const claimed = await claim(ctx, payload.itemId, undefined, tx, {
      ownerId: row.ownerId,
      batchId: row.batchId,
      generation: payload.generation,
    });
    if (!claimed) throw new Error("Import claim changed; retry delivery");
    return claimed;
  });
  if (!item) return;
  await runClaimed(ctx, item);
  // Do not acknowledge an interrupted run unless the durable state is terminal or superseded.
  const latest = await workflowRepo.getItem(db, item.ownerId, item.batchId, item.id);
  if (latest && importDeliveryDecision(latest, payload.generation) !== "ack")
    throw new ImportQueueDelay(leaseDelay(latest));
}

/** SDK callback is mounted only as a Vercel private queue/v2beta function, never as an HTTP API route. */
export function createVercelImportWorkflowHandler(
  getContext: () => WorkflowWorkerContext | Promise<WorkflowWorkerContext>,
) {
  const client = new QueueClient({ region: "sin1" });
  return client.handleCallback(
    async (message: unknown, metadata) => {
      if (metadata.topicName !== VERCEL_IMPORT_TOPIC) return;
      const parsed = importQueuePayload.safeParse(message);
      if (!parsed.success) return;
      await consumeImportWorkflowMessage(await getContext(), parsed.data);
    },
    {
      visibilityTimeoutSeconds: 300,
      retry: (error, metadata) => ({
        afterSeconds:
          error instanceof ImportQueueDelay
            ? error.afterSeconds
            : Math.min(300, 60 * Math.max(1, metadata.deliveryCount)),
      }),
    },
  );
}

/** DB is authoritative; a periodic durable-job dispatcher recovers queued and stale work after process restart. */
async function sweep(ctx: WorkflowWorkerContext, boss: PgBoss) {
  const db = ctx.database.db;
  const waiting = await db
    .select({ item: importWorkflowItem, upload: fileUpload })
    .from(importWorkflowItem)
    .innerJoin(
      fileUpload,
      and(
        eq(fileUpload.id, importWorkflowItem.uploadId),
        eq(fileUpload.ownerId, importWorkflowItem.ownerId),
      ),
    )
    .where(
      and(
        eq(importWorkflowItem.status, "waiting_upload"),
        inArray(fileUpload.status, ["completed", "canceled", "failed"]),
      ),
    )
    .orderBy(asc(importWorkflowItem.createdAt))
    .limit(100);
  for (const { item, upload } of waiting) {
    const status =
      upload.status === "completed" && upload.fileId
        ? "waiting_processing"
        : upload.status === "canceled"
          ? "canceled"
          : "failed";
    const [changed] = await db
      .update(importWorkflowItem)
      .set({
        status,
        stage: status === "waiting_processing" ? "verifying" : "upload",
        fileId: upload.fileId,
        reasonCode: upload.errorCode,
        updatedAt: new Date(),
      })
      .where(
        and(eq(importWorkflowItem.id, item.id), eq(importWorkflowItem.status, "waiting_upload")),
      )
      .returning();
    if (changed) await workflowNotice(db, changed);
  }
  const stale = await db
    .select()
    .from(importWorkflowItem)
    .where(
      and(eq(importWorkflowItem.status, "running"), lt(importWorkflowItem.leaseUntil, new Date())),
    )
    .limit(100);
  for (const item of stale) await recoverExpiredLease(db, item);
  const ready = await db
    .select({ id: importWorkflowItem.id })
    .from(importWorkflowItem)
    .where(
      and(
        eq(importWorkflowItem.status, "queued"),
        or(isNull(importWorkflowItem.leaseUntil), lte(importWorkflowItem.leaseUntil, new Date())),
      ),
    )
    .orderBy(asc(importWorkflowItem.createdAt))
    .limit(100);
  for (const item of ready) await boss.send(QUEUE, { itemId: item.id }, { singletonKey: item.id });
}
export async function registerImportWorkflowWorker(
  boss: PgBoss,
  ctx: WorkflowWorkerContext,
): Promise<() => Promise<void>> {
  await boss.createQueue(QUEUE, {
    policy: "exclusive",
    retryLimit: 2,
    retryDelay: 5,
    expireInSeconds: 600,
  });
  await boss.work(QUEUE, { batchSize: 1, localConcurrency: 1 }, async (jobs) => {
    for (const job of jobs) {
      const parsed = payloadSchema.safeParse(job.data);
      if (!parsed.success) continue;
      const [candidate] = await ctx.database.db
        .select()
        .from(importWorkflowItem)
        .where(eq(importWorkflowItem.id, parsed.data.itemId))
        .limit(1);
      if (!candidate) continue;
      await consumeImportWorkflowMessage(ctx, importQueueMessage(candidate)).catch((error) => {
        // The durable local sweep finds due queued records again; no password or payload is retained.
        if (!(error instanceof ImportQueueDelay)) throw error;
      });
    }
  });
  let busy: Promise<void> | undefined;
  const tick = () => {
    if (!busy) {
      busy = sweep(ctx, boss)
        .catch(() => ctx.logger.warn("Import workflow dispatch failed; will retry"))
        .finally(() => {
          busy = undefined;
        });
    }
  };
  tick();
  const interval = setInterval(tick, 2000);
  return async () => {
    clearInterval(interval);
    await busy;
    await boss.offWork(QUEUE);
  };
}
