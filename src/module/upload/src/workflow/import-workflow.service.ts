import type { FileRow, PrivateFilesExecutor } from "@timestate/module-private-files";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { CreateWorkflowBody, WorkflowFilter } from "./import-workflow.schema.js";

import { randomUUID } from "node:crypto";

import { and, desc, eq, inArray, isNotNull, isNull, lt, lte, or } from "drizzle-orm";

import { recordNotification } from "@timestate/module-notifications";
import {
  checkStorageQuota,
  privateFilesRepository as files,
  findVerifiedContentMatch,
} from "@timestate/module-private-files";
import {
  fileUpload,
  importWorkflowBatch,
  importWorkflowItem,
  importWorkflowJournal,
} from "@timestate/packages-db";
import { failed, success } from "@timestate/packages-errors";

import {
  cancelActiveUploadInTransaction,
  discardTerminalUploadChunks,
  matchesUploadIntent,
  reserveUploadInTransaction,
  validateUploadIntent,
} from "../services/upload.service.js";
import { importQueueMessage } from "./import-workflow.dispatcher.js";
import { terminalWorkflowMetrics } from "./import-workflow.metrics.js";
import {
  isSettledImportStatus,
  summarizeImportNotification,
} from "./import-workflow.notifications.js";
import { type BatchRow, type WorkflowItemRow, workflowRepo } from "./import-workflow.repository.js";

const missing = () => failed("Import workflow not found", { code: "NOT_FOUND" });
const invalid = (message: string) => failed(message, { code: "VALIDATION_FAILED" });
function owner(ctx: TimestateRpcContext) {
  if (!ctx.user) throw new Error("Authenticated user required");
  return ctx.user.id;
}
export async function workflowNotice(
  db: PrivateFilesExecutor,
  row: Pick<
    WorkflowItemRow,
    "id" | "ownerId" | "batchId" | "attempts" | "status" | "stage" | "updatedAt"
  >,
) {
  await recordNotification(db, {
    ownerId: row.ownerId,
    eventKey: `import:${row.id}:${row.attempts}:${row.status}:${row.stage}:${row.updatedAt.getTime()}`,
    kind: "import.workflow",
    message: `Import ${row.status}: ${row.stage}`,
    targetId: row.id,
    inboxVisible: false,
  });
  if (!isSettledImportStatus(row.status)) return;
  const items = await workflowRepo.items(db, row.ownerId, row.batchId);
  if (items.length && items.every((item) => isSettledImportStatus(item.status))) {
    const reviews = await db
      .select({
        itemId: importWorkflowJournal.itemId,
        attempt: importWorkflowJournal.attempt,
      })
      .from(importWorkflowJournal)
      .where(
        and(
          eq(importWorkflowJournal.ownerId, row.ownerId),
          eq(importWorkflowJournal.batchId, row.batchId),
          eq(importWorkflowJournal.substep, "organize_file"),
          eq(importWorkflowJournal.reasonCode, "FOLDER_REVIEW"),
        ),
      );
    const result = summarizeImportNotification(items, reviews);
    if (!result) return;
    await recordNotification(db, {
      ownerId: row.ownerId,
      eventKey: `import:batch:${row.batchId}:${result.fingerprint}`,
      kind: "import.workflow",
      message: result.message,
      targetId: row.batchId,
      preference: result.actionRequired ? "actionRequired" : "importResults",
    });
  } else if (row.status === "needs_password") {
    await recordNotification(db, {
      ownerId: row.ownerId,
      eventKey: `import:password:${row.id}:${row.attempts}`,
      kind: "import.workflow",
      message: "A document needs a password to continue processing",
      targetId: row.batchId,
      preference: "actionRequired",
    });
  }
}
async function view(db: PrivateFilesExecutor, ownerId: string, batch: BatchRow) {
  const [record] = await workflowRepo.viewBatches(db, ownerId, [batch]);
  if (!record) throw new Error("Missing import view");
  return success(record, "Import workflow retrieved");
}
function mayCancel(s: string) {
  return [
    "waiting_upload",
    "waiting_processing",
    "queued",
    "running",
    "failed",
    "blocked",
    "needs_password",
  ].includes(s);
}
/** Serverless hosts have no local sweep. Reconcile upload and lost password state for this owner only. */
async function reconcileCloudUploadStates(ctx: TimestateRpcContext, ownerId: string) {
  await files.transaction(ctx.database, ownerId, async (tx) => {
    const waiting = await tx
      .select({ item: importWorkflowItem, upload: fileUpload })
      .from(importWorkflowItem)
      .innerJoin(
        fileUpload,
        and(eq(fileUpload.id, importWorkflowItem.uploadId), eq(fileUpload.ownerId, ownerId)),
      )
      .where(
        and(
          eq(importWorkflowItem.ownerId, ownerId),
          eq(importWorkflowItem.status, "waiting_upload"),
          inArray(fileUpload.status, ["completed", "canceled", "failed"]),
        ),
      )
      .limit(100);
    for (const { item, upload } of waiting) {
      const terminalStatus = upload.status === "canceled" ? "canceled" : "failed";
      const status =
        upload.status === "completed" && upload.fileId ? "waiting_processing" : terminalStatus;
      const [changed] = await tx
        .update(importWorkflowItem)
        .set({
          status,
          stage: status === "waiting_processing" ? "verifying" : "upload",
          fileId: upload.fileId,
          reasonCode: upload.errorCode,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(importWorkflowItem.ownerId, ownerId),
            eq(importWorkflowItem.id, item.id),
            eq(importWorkflowItem.status, "waiting_upload"),
          ),
        )
        .returning();
      if (changed) await workflowNotice(tx, changed);
    }
    const stalePasswords = await tx
      .update(importWorkflowItem)
      .set({
        status: "needs_password",
        reasonCode: "PASSWORD_REQUIRED",
        runToken: null,
        leaseUntil: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(importWorkflowItem.ownerId, ownerId),
          eq(importWorkflowItem.status, "running"),
          eq(importWorkflowItem.reasonCode, "PASSWORD_RESUME"),
          lt(importWorkflowItem.leaseUntil, new Date()),
        ),
      )
      .returning();
    for (const item of stalePasswords) await workflowNotice(tx, item);
    // A queued delivery can be stranded on an older deployment before the worker claims it.
    // Owner-scoped polling repairs only stale, explicitly started items; the claim/lease
    // and generation fences keep duplicate deliveries from performing duplicate work.
    const cutoff = new Date(Date.now() - 120_000);
    const stuck = await tx
      .select({ id: importWorkflowItem.id })
      .from(importWorkflowItem)
      .where(
        and(
          eq(importWorkflowItem.ownerId, ownerId),
          eq(importWorkflowItem.status, "queued"),
          isNotNull(importWorkflowItem.fileId),
          lt(importWorkflowItem.updatedAt, cutoff),
          or(isNull(importWorkflowItem.leaseUntil), lte(importWorkflowItem.leaseUntil, new Date())),
        ),
      )
      .limit(20);
    if (stuck.length) {
      const claimed = await tx
        .update(importWorkflowItem)
        .set({ updatedAt: new Date() })
        .where(
          and(
            eq(importWorkflowItem.ownerId, ownerId),
            eq(importWorkflowItem.status, "queued"),
            lt(importWorkflowItem.updatedAt, cutoff),
            or(
              isNull(importWorkflowItem.leaseUntil),
              lte(importWorkflowItem.leaseUntil, new Date()),
            ),
            inArray(
              importWorkflowItem.id,
              stuck.map((row) => row.id),
            ),
          ),
        )
        .returning();
      if (claimed.length) {
        try {
          await ctx.importWorkflowDispatcher?.(claimed.map(importQueueMessage));
        } catch {
          ctx.logger.warn("Queued import redispatch unavailable; will retry after cooldown");
        }
      }
    }
  });
}

export const workflowService = {
  async create(ctx: TimestateRpcContext, body: CreateWorkflowBody) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      const existing = await workflowRepo.byKey(tx, ownerId, body.idempotencyKey);
      if (existing) {
        const items = await workflowRepo.items(tx, ownerId, existing.id);
        if ("uploadIds" in body) {
          if (
            items.length !== body.uploadIds.length ||
            items.some((row) => row.clientFileId !== null || !body.uploadIds.includes(row.uploadId))
          )
            return invalid("Idempotency key already used for another import");
        } else {
          const uploads = await tx
            .select()
            .from(fileUpload)
            .where(
              and(
                eq(fileUpload.ownerId, ownerId),
                inArray(
                  fileUpload.id,
                  items.map((item) => item.uploadId),
                ),
              ),
            );
          if (
            items.length !== body.files.length ||
            body.files.some((intent) => {
              const item = items.find((row) => row.clientFileId === intent.clientFileId);
              const upload = uploads.find((row) => row.id === item?.uploadId);
              return !(upload && matchesUploadIntent(upload, intent));
            })
          )
            return invalid("Idempotency key already used for another import");
        }
        return view(tx, ownerId, existing);
      }
      let uploads: (typeof fileUpload.$inferSelect & { clientFileId: string | null })[] = [];
      if ("uploadIds" in body) {
        const rows = await tx
          .select()
          .from(fileUpload)
          .where(and(eq(fileUpload.ownerId, ownerId), inArray(fileUpload.id, body.uploadIds)));
        if (rows.length !== body.uploadIds.length) return missing();
        const assigned = await tx
          .select({ id: importWorkflowItem.id })
          .from(importWorkflowItem)
          .where(
            and(
              eq(importWorkflowItem.ownerId, ownerId),
              inArray(importWorkflowItem.uploadId, body.uploadIds),
            ),
          )
          .limit(1);
        if (assigned.length) return invalid("An upload is already assigned to an import workflow");
        uploads = rows.map((row) => ({ ...row, clientFileId: null }));
      } else {
        // Validate every intent before any write, so a malformed intent cannot leave reservations.
        for (const intent of body.files) {
          const problem = await validateUploadIntent(tx, ownerId, intent);
          if (problem) return problem;
        }
      }
      const duplicates = new Map<string, FileRow>();
      if ("files" in body) {
        for (const intent of body.files) {
          const duplicate = await findVerifiedContentMatch(tx, ctx.objectStorage, ownerId, intent);
          if (duplicate) duplicates.set(intent.clientFileId, duplicate);
        }
        const reservationBytes = body.files.reduce(
          (sum, intent) => sum + (duplicates.has(intent.clientFileId) ? 0 : intent.totalBytes),
          0,
        );
        const quota = reservationBytes
          ? await checkStorageQuota(tx, ownerId, ctx.objectStorage, reservationBytes)
          : null;
        if (quota) return quota;
      }
      const [batch] = await tx
        .insert(importWorkflowBatch)
        .values({ id: randomUUID(), ownerId, idempotencyKey: body.idempotencyKey })
        .returning();
      if (!batch) throw new Error("Batch insert failed");
      if ("files" in body) {
        for (const intent of body.files) {
          const row = await reserveUploadInTransaction(
            tx,
            ownerId,
            {
              ...intent,
              idempotencyKey: `import:${batch.id}:${intent.clientFileId}`,
            },
            duplicates.get(intent.clientFileId),
          );
          uploads.push({ ...row, clientFileId: intent.clientFileId });
        }
      }
      const items = await tx
        .insert(importWorkflowItem)
        .values(
          uploads.map((upload) => ({
            id: randomUUID(),
            ownerId,
            batchId: batch.id,
            uploadId: upload.id,
            clientFileId: upload.clientFileId,
            fileId: upload.fileId,
            status:
              upload.status === "completed"
                ? "waiting_processing"
                : upload.status === "canceled"
                  ? "canceled"
                  : upload.status === "failed"
                    ? "failed"
                    : "waiting_upload",
            stage: upload.status === "completed" ? "verifying" : "upload",
            reasonCode: upload.errorCode,
          })),
        )
        .returning();
      for (const item of items) await workflowNotice(tx, item);
      return view(tx, ownerId, batch);
    });
  },
  /** Explicit, owner-authorized manual gate. Upload completion alone never queues new processing. */
  async startProcessing(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      const batch = await workflowRepo.batch(tx, ownerId, id);
      if (!batch) return missing();
      const items = await workflowRepo.items(tx, ownerId, id);
      const pending = items.filter((item) =>
        ["waiting_upload", "waiting_processing"].includes(item.status),
      );
      if (!pending.length) {
        if (
          batch.processingStartedAt ||
          items.some(
            (item) =>
              item.attempts > 0 ||
              ["queued", "running", "completed", "needs_password"].includes(item.status),
          )
        ) {
          // An explicit repeat also recovers queued work from an expired delivery/deployment.
          await ctx.importWorkflowDispatcher?.(
            items
              .filter(
                (item) =>
                  item.status === "queued" ||
                  (item.status === "running" && item.reasonCode !== "PASSWORD_RESUME"),
              )
              .map(importQueueMessage),
          );
          return view(tx, ownerId, batch);
        }
        const [started] = await tx
          .update(importWorkflowBatch)
          .set({ processingStartedAt: new Date() })
          .where(and(eq(importWorkflowBatch.ownerId, ownerId), eq(importWorkflowBatch.id, id)))
          .returning();
        return view(tx, ownerId, started ?? batch);
      }
      const uploads = await tx
        .select()
        .from(fileUpload)
        .where(
          and(
            eq(fileUpload.ownerId, ownerId),
            inArray(
              fileUpload.id,
              pending.map((item) => item.uploadId),
            ),
          ),
        );
      if (uploads.length !== pending.length) return missing();
      if (uploads.some((upload) => ["initiated", "uploading"].includes(upload.status)))
        return invalid("Finish all uploads before starting processing");
      const [started] = batch.processingStartedAt
        ? [batch]
        : await tx
            .update(importWorkflowBatch)
            .set({ processingStartedAt: new Date() })
            .where(and(eq(importWorkflowBatch.ownerId, ownerId), eq(importWorkflowBatch.id, id)))
            .returning();
      const dispatch: WorkflowItemRow[] = [];
      // Completed uploads may be observed before the periodic worker's status reconciliation.
      for (const item of pending) {
        const upload = uploads.find((row) => row.id === item.uploadId);
        if (!upload) continue;
        const verified = upload.status === "completed" && upload.fileId !== null;
        const status = verified ? "queued" : upload.status === "canceled" ? "canceled" : "failed";
        const [changed] = await tx
          .update(importWorkflowItem)
          .set({
            status,
            stage: verified ? "verifying" : "upload",
            fileId: upload.fileId,
            reasonCode: verified ? null : upload.errorCode,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(importWorkflowItem.ownerId, ownerId),
              eq(importWorkflowItem.id, item.id),
              inArray(importWorkflowItem.status, ["waiting_upload", "waiting_processing"]),
            ),
          )
          .returning();
        if (changed) {
          await workflowNotice(tx, changed);
          if (changed.status === "queued") dispatch.push(changed);
        }
      }
      await ctx.importWorkflowDispatcher?.(dispatch.map(importQueueMessage));
      return view(tx, ownerId, started ?? batch);
    });
  },
  async get(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    if (ctx.importWorkflowDispatcher) await reconcileCloudUploadStates(ctx, ownerId);
    const batch = await workflowRepo.batch(ctx.database.db, ownerId, id);
    return batch ? view(ctx.database.db, ownerId, batch) : missing();
  },
  async list(ctx: TimestateRpcContext, filter: WorkflowFilter) {
    if (ctx.importWorkflowDispatcher) await reconcileCloudUploadStates(ctx, owner(ctx));
    return success(
      await workflowRepo.list(ctx.database.db, owner(ctx), filter),
      "Import workflows retrieved",
    );
  },
  async retryItem(ctx: TimestateRpcContext, id: string, itemId: string) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      const batch = await workflowRepo.batch(tx, ownerId, id);
      const item = await workflowRepo.getItem(tx, ownerId, id, itemId);
      if (!(batch && item)) return missing();
      if (!batch.processingStartedAt && item.attempts === 0)
        return invalid("Start processing before retrying an import");
      const [priorClassification] =
        item.status === "completed"
          ? await tx
              .select({ reasonCode: importWorkflowJournal.reasonCode })
              .from(importWorkflowJournal)
              .where(
                and(
                  eq(importWorkflowJournal.ownerId, ownerId),
                  eq(importWorkflowJournal.itemId, item.id),
                  eq(importWorkflowJournal.substep, "classify_document"),
                ),
              )
              .orderBy(desc(importWorkflowJournal.attempt), desc(importWorkflowJournal.timestamp))
              .limit(1)
          : [];
      if (
        !(
          ["failed", "blocked"].includes(item.status) ||
          (item.status === "completed" &&
            priorClassification?.reasonCode === "CLASSIFICATION_UNAVAILABLE")
        )
      )
        return invalid(
          "Only failed or blocked imports, or unavailable classification, can be retried",
        );
      const [upload] = await tx
        .select()
        .from(fileUpload)
        .where(and(eq(fileUpload.ownerId, ownerId), eq(fileUpload.id, item.uploadId)))
        .limit(1);
      if (upload?.status !== "completed" || !upload.fileId)
        return invalid("Retry requires a completed upload");
      const [changed] = await tx
        .update(importWorkflowItem)
        .set({
          status: "queued",
          stage: "verifying",
          fileId: upload.fileId,
          consecutiveAttempts: 0,
          runToken: null,
          leaseUntil: null,
          reasonCode: null,
          chunkCount: item.chunkCount,
          updatedAt: new Date(),
        })
        .where(and(eq(importWorkflowItem.id, itemId), eq(importWorkflowItem.status, item.status)))
        .returning();
      if (!changed) return invalid("Import state changed; refresh and retry");
      await workflowNotice(tx, changed);
      await ctx.importWorkflowDispatcher?.([importQueueMessage(changed)]);
      return view(tx, ownerId, batch);
    });
  },
  async cancel(ctx: TimestateRpcContext, id: string, itemId?: string) {
    const ownerId = owner(ctx);
    const cleanupIds = new Set<string>();
    const newlyCanceled: WorkflowItemRow[] = [];
    const response = await files.transaction(ctx.database, ownerId, async (tx) => {
      const batch = await workflowRepo.batch(tx, ownerId, id);
      if (!batch) return missing();
      const items = itemId
        ? [await workflowRepo.getItem(tx, ownerId, id, itemId)]
        : await workflowRepo.items(tx, ownerId, id);
      if (itemId && !items[0]) return missing();
      if (itemId && items[0]?.status === "completed")
        return invalid("Completed imports cannot be canceled");
      const targets = items.filter((item): item is WorkflowItemRow =>
        Boolean(item && mayCancel(item.status)),
      );
      // Also reconcile previously canceled items from interrupted legacy clients.
      const canceledItems = items.filter(
        (item): item is WorkflowItemRow => item?.status === "canceled",
      );
      if (targets.length) {
        const changed = await tx
          .update(importWorkflowItem)
          .set({
            status: "canceled",
            runToken: null,
            leaseUntil: null,
            reasonCode: null,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(importWorkflowItem.ownerId, ownerId),
              inArray(
                importWorkflowItem.id,
                targets.map((i) => i.id),
              ),
              inArray(importWorkflowItem.status, [
                "waiting_upload",
                "waiting_processing",
                "queued",
                "running",
                "failed",
                "blocked",
                "needs_password",
              ]),
            ),
          )
          .returning();
        for (const item of changed) {
          await workflowNotice(tx, item);
          canceledItems.push(item);
          // Count a newly canceled in-flight import, not a previously settled failure/review.
          if (
            targets.some(
              (target) => target.id === item.id && !["failed", "blocked"].includes(target.status),
            )
          )
            newlyCanceled.push(item);
        }
      }
      // No network inside the transaction. The upload and item changes commit atomically;
      // a concurrent finalizer must recheck active status under this same owner lock.
      for (const item of canceledItems) {
        const upload = await cancelActiveUploadInTransaction(tx, ownerId, item.uploadId);
        if (upload?.status === "canceled") cleanupIds.add(upload.id);
      }
      return view(tx, ownerId, batch);
    });
    for (const uploadId of cleanupIds) await discardTerminalUploadChunks(ctx, ownerId, uploadId);
    for (const item of newlyCanceled) await terminalWorkflowMetrics(ctx, item, "canceled");
    return response;
  },
};
