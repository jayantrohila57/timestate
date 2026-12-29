import type { PgBoss } from "@timestate/packages-queue";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { WorkflowItemStatus, WorkflowStage } from "./import-workflow.schema.js";

import { randomUUID } from "node:crypto";

import { and, asc, eq, inArray, lt, sql } from "drizzle-orm";
import { z } from "zod";

import { createObjectStorageService } from "@timestate/feature-object-storage";
import {
  applyDocumentClassification,
  type ClassificationDecision,
  classifyIndexedDocument,
  inspectBytes,
  metadataRepository,
  processDocumentRag,
} from "@timestate/module-metadata";
import { fileKind, privateFilesRepository as files } from "@timestate/module-private-files";
import { sha256Hex } from "@timestate/packages-crypto";
import { fileUpload, importWorkflowItem, importWorkflowJournal } from "@timestate/packages-db";
import { failed, success } from "@timestate/packages-errors";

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
) {
  const db = ctx.database.db;
  const predicate = passwordAttempt
    ? and(
        eq(importWorkflowItem.id, itemId),
        eq(importWorkflowItem.ownerId, passwordAttempt.ownerId),
        eq(importWorkflowItem.batchId, passwordAttempt.batchId),
        eq(importWorkflowItem.status, "needs_password"),
      )
    : and(eq(importWorkflowItem.id, itemId), eq(importWorkflowItem.status, "queued"));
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
  await files.transaction(ctx.database, item.ownerId, async (tx) => {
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
    if (!changed) return;
    if (classification && item.fileId) {
      const startedAt = new Date();
      const [upload] = await tx
        .select({ folderId: fileUpload.folderId })
        .from(fileUpload)
        .where(and(eq(fileUpload.id, item.uploadId), eq(fileUpload.ownerId, item.ownerId)))
        .limit(1);
      const reason =
        classification.route && upload
          ? await applyDocumentClassification(
              tx,
              item.ownerId,
              item.fileId,
              upload.folderId,
              classification,
            )
          : "FOLDER_REVIEW";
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
  });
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

async function verifyMetadata(ctx: WorkflowWorkerContext, item: WorkflowItemRow) {
  if (!item.fileId) return { status: "failed" as const, reason: "FILE_NOT_FOUND" };
  const file = await files.findFile(ctx.database.db, item.ownerId, item.fileId);
  if (!file) return { status: "failed" as const, reason: "FILE_NOT_FOUND" };
  await substep(ctx, item, "verifying", "object_read_checksum", "running");
  const storage = createObjectStorageService({ client: ctx.s3, bucket: ctx.objectStorage.bucket });
  const bytes = await storage.getObjectBody(file.objectKey);
  if (bytes.byteLength !== file.sizeBytes || sha256Hex(bytes) !== file.sha256Hex)
    return { status: "failed" as const, reason: "CHECKSUM_MISMATCH" };
  await substep(ctx, item, "verifying", "object_read_checksum", "completed");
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
      const verified = await verifyMetadata(ctx, item);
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
  const row = await claim(ctx, itemId, { ownerId: ctx.user.id, batchId });
  if (!row) return failed("This import is not awaiting a password", { code: "VALIDATION_FAILED" });
  await runClaimed(ctx, row, password);
  const [record] = await workflowRepo.viewBatches(ctx.database.db, ctx.user.id, [batch]);
  if (!record) return failed("Import workflow not found", { code: "NOT_FOUND" });
  return success(record, "Password attempt processed; review workflow status");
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
  for (const item of stale) {
    // A lost password attempt cannot be resumed because the password deliberately never persists.
    const status =
      item.reasonCode === "PASSWORD_RESUME"
        ? "needs_password"
        : item.consecutiveAttempts >= maxAttempts
          ? "failed"
          : "queued";
    const [changed] = await db
      .update(importWorkflowItem)
      .set({
        status,
        reasonCode:
          status === "failed"
            ? "WORKER_RETRIES_EXHAUSTED"
            : status === "needs_password"
              ? "PASSWORD_REQUIRED"
              : null,
        runToken: null,
        leaseUntil: null,
        updatedAt: new Date(),
      })
      .where(and(itemIdWhere(item), lt(importWorkflowItem.leaseUntil, new Date())))
      .returning();
    if (changed) await workflowNotice(db, changed);
  }
  const ready = await db
    .select({ id: importWorkflowItem.id })
    .from(importWorkflowItem)
    .where(eq(importWorkflowItem.status, "queued"))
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
      const item = await claim(ctx, parsed.data.itemId);
      if (item) await runClaimed(ctx, item);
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
