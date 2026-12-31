import type { PrivateFilesExecutor } from "@timestate/module-private-files";

import { createHash } from "node:crypto";

import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  isNull,
  lt,
  or,
  sql,
} from "drizzle-orm";

import {
  fileCategory,
  fileUpload,
  getUserWorkflowAiUsage,
  importWorkflowBatch,
  importWorkflowItem,
  importWorkflowJournal,
  privateFile,
  privateFileMetadata,
  privateFolder,
  ragChunk,
  ragDocument,
} from "@timestate/packages-db";

import {
  type WorkflowFilter,
  workflowBatchRecord,
  workflowItemRecord,
} from "./import-workflow.schema.js";

export type WorkflowItemRow = typeof importWorkflowItem.$inferSelect;
export type BatchRow = typeof importWorkflowBatch.$inferSelect;
// Public attempt identifiers correlate events without disclosing the internal concurrency lease token.
function publicAttemptId(token: string | null) {
  if (!token) return null;
  const hex = createHash("sha256").update("import-journal:").update(token).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
const terminal = (status: string) =>
  ["completed", "failed", "blocked", "needs_password", "canceled"].includes(status);
export function aggregateWorkflowStatus(
  items: readonly { status: string }[],
):
  | "pending"
  | "waiting_processing"
  | "running"
  | "completed"
  | "partial"
  | "failed"
  | "blocked"
  | "needs_password"
  | "canceled" {
  if (items.every((i) => i.status === "completed")) return "completed";
  if (items.every((i) => i.status === "canceled")) return "canceled";
  if (items.every((i) => i.status === "blocked")) return "blocked";
  if (items.some((i) => i.status === "waiting_upload"))
    return items.some((i) => i.status === "running" || terminal(i.status)) ? "running" : "pending";
  if (items.some((i) => i.status === "queued" || i.status === "running")) return "running";
  if (items.some((i) => i.status === "waiting_processing")) return "waiting_processing";
  if (
    items.some((i) => i.status === "needs_password") &&
    !items.some((i) => ["waiting_upload", "queued", "running"].includes(i.status))
  )
    return "needs_password";
  if (items.every((i) => i.status === "failed")) return "failed";
  if (items.every((i) => terminal(i.status))) return "partial";
  if (items.some((i) => i.status === "running" || terminal(i.status))) return "running";
  return "pending";
}
export const workflowRepo = {
  async batch(db: PrivateFilesExecutor, ownerId: string, id: string) {
    return (
      await db
        .select()
        .from(importWorkflowBatch)
        .where(and(eq(importWorkflowBatch.ownerId, ownerId), eq(importWorkflowBatch.id, id)))
        .limit(1)
    )[0];
  },
  async byKey(db: PrivateFilesExecutor, ownerId: string, key: string) {
    return (
      await db
        .select()
        .from(importWorkflowBatch)
        .where(
          and(
            eq(importWorkflowBatch.ownerId, ownerId),
            eq(importWorkflowBatch.idempotencyKey, key),
          ),
        )
        .limit(1)
    )[0];
  },
  items(db: PrivateFilesExecutor, ownerId: string, batchId: string) {
    return db
      .select()
      .from(importWorkflowItem)
      .where(and(eq(importWorkflowItem.ownerId, ownerId), eq(importWorkflowItem.batchId, batchId)))
      .orderBy(asc(importWorkflowItem.createdAt), asc(importWorkflowItem.id));
  },
  async getItem(db: PrivateFilesExecutor, ownerId: string, batchId: string, itemId: string) {
    return (
      await db
        .select()
        .from(importWorkflowItem)
        .where(
          and(
            eq(importWorkflowItem.ownerId, ownerId),
            eq(importWorkflowItem.batchId, batchId),
            eq(importWorkflowItem.id, itemId),
          ),
        )
        .limit(1)
    )[0];
  },
  async viewBatches(db: PrivateFilesExecutor, ownerId: string, batches: BatchRow[]) {
    if (!batches.length) return [];
    const rows = await db
      .select({
        item: importWorkflowItem,
        upload: fileUpload,
        details: privateFileMetadata.details,
        folderId: privateFile.folderId,
        folderName: privateFolder.name,
        category: fileCategory.category,
      })
      .from(importWorkflowItem)
      .innerJoin(
        fileUpload,
        and(
          eq(fileUpload.id, importWorkflowItem.uploadId),
          eq(fileUpload.ownerId, importWorkflowItem.ownerId),
        ),
      )
      .leftJoin(
        privateFile,
        and(
          eq(privateFile.id, importWorkflowItem.fileId),
          eq(privateFile.ownerId, importWorkflowItem.ownerId),
          isNull(privateFile.deletedAt),
        ),
      )
      .leftJoin(privateFileMetadata, eq(privateFileMetadata.fileId, privateFile.id))
      .leftJoin(
        privateFolder,
        and(
          eq(privateFolder.id, privateFile.folderId),
          eq(privateFolder.ownerId, ownerId),
          isNull(privateFolder.deletedAt),
        ),
      )
      .leftJoin(
        fileCategory,
        and(eq(fileCategory.fileId, privateFile.id), eq(fileCategory.ownerId, ownerId)),
      )
      .where(
        and(
          eq(importWorkflowItem.ownerId, ownerId),
          inArray(
            importWorkflowItem.batchId,
            batches.map((b) => b.id),
          ),
        ),
      )
      .orderBy(asc(importWorkflowItem.createdAt), asc(importWorkflowItem.id));
    // Only provenance for actually persisted chunks; never read content or embedding vectors.
    const indexedFileIds = [
      ...new Set(
        rows.flatMap(({ item }) =>
          item.status === "completed" && item.fileId ? [item.fileId] : [],
        ),
      ),
    ];
    const chunks = indexedFileIds.length
      ? await db
          .select({
            fileId: ragChunk.fileId,
            ordinal: ragChunk.ordinal,
            sourcePage: ragChunk.sourcePage,
            rowStart: ragChunk.rowStart,
            rowEnd: ragChunk.rowEnd,
          })
          .from(ragChunk)
          .innerJoin(ragDocument, eq(ragDocument.fileId, ragChunk.fileId))
          .innerJoin(
            privateFile,
            and(
              eq(privateFile.id, ragDocument.fileId),
              eq(privateFile.ownerId, ragDocument.ownerId),
              eq(privateFile.sha256Hex, ragDocument.sourceHash),
              isNull(privateFile.deletedAt),
            ),
          )
          .where(
            and(
              eq(ragDocument.ownerId, ownerId),
              inArray(ragChunk.fileId, indexedFileIds),
              lt(ragChunk.ordinal, 20),
            ),
          )
          .orderBy(asc(ragChunk.fileId), asc(ragChunk.ordinal))
      : [];
    const chunksByFile = new Map<string, Omit<(typeof chunks)[number], "fileId">[]>();
    for (const { fileId, ...chunk } of chunks) {
      const list = chunksByFile.get(fileId) ?? [];
      list.push(chunk);
      chunksByFile.set(fileId, list);
    }
    const journal = await db
      .select()
      .from(importWorkflowJournal)
      .where(
        and(
          eq(importWorkflowJournal.ownerId, ownerId),
          inArray(
            importWorkflowJournal.batchId,
            batches.map((b) => b.id),
          ),
        ),
      )
      .orderBy(
        asc(importWorkflowJournal.timestamp),
        sql`case ${importWorkflowJournal.stage} when 'upload' then 0 when 'verifying' then 1 when 'metadata' then 2 when 'extracting' then 3 else 4 end`,
        sql`${importWorkflowJournal.substep} is not null`,
        asc(importWorkflowJournal.id),
      );
    const byItem = new Map<string, typeof journal>();
    for (const entry of journal) {
      const values = byItem.get(entry.itemId) ?? [];
      values.push(entry);
      byItem.set(entry.itemId, values);
    }
    const usage = await getUserWorkflowAiUsage(
      db,
      ownerId,
      batches.map((batch) => batch.id),
    );
    return batches.map((batch) => {
      const items = rows
        .filter((x) => x.item.batchId === batch.id)
        .map(({ item, upload, details, folderId, folderName, category }) =>
          workflowItemRecord.parse({
            ...item,
            aiUsage: usage.filter((row) => row.itemId === item.id),
            fileName: upload.fileName,
            deduplicated: upload.deduplicated,
            mimeType: upload.mimeType,
            folderId,
            folderName,
            category,
            classificationReason:
              (byItem.get(item.id) ?? [])
                .filter(
                  (event) => event.substep === "classify_document" && event.status !== "running",
                )
                .at(-1)?.reasonCode ?? null,
            organizationReason:
              (byItem.get(item.id) ?? [])
                .filter((event) => event.substep === "organize_file" && event.status !== "running")
                .at(-1)?.reasonCode ?? null,
            ...(typeof details?.["pageCount"] === "number" && details["pageCount"] > 0
              ? { pageCount: details["pageCount"] }
              : {}),
            ...(item.fileId && chunksByFile.has(item.fileId)
              ? { indexedChunkSummaries: chunksByFile.get(item.fileId) }
              : {}),
            journal: (byItem.get(item.id) ?? []).map((event) => ({
              ...event,
              attemptId: publicAttemptId(event.attemptId),
              timestamp: event.timestamp.toISOString(),
              startedAt: event.startedAt?.toISOString() ?? null,
              endedAt: event.endedAt?.toISOString() ?? null,
              durationMs:
                event.startedAt && event.endedAt
                  ? Math.max(0, event.endedAt.getTime() - event.startedAt.getTime())
                  : null,
            })),
            ...(details?.["encrypted"] === true
              ? { encryption: "encrypted" }
              : details?.["encrypted"] === false
                ? { encryption: "unencrypted" }
                : {}),
            uploadStatus: upload.status,
            totalBytes: upload.totalBytes,
            receivedBytes: upload.receivedBytes,
            createdAt: item.createdAt.toISOString(),
            updatedAt: item.updatedAt.toISOString(),
          }),
        );
      return workflowBatchRecord.parse({
        id: batch.id,
        processingStartedAt: batch.processingStartedAt?.toISOString() ?? null,
        processingStarted: Boolean(
          batch.processingStartedAt ||
            items.some(
              (item) =>
                item.attempts > 0 ||
                ["queued", "running", "completed", "needs_password"].includes(item.status),
            ),
        ),
        status: aggregateWorkflowStatus(items),
        total: items.length,
        finished: items.filter((i) => terminal(i.status) && i.status !== "needs_password").length,
        items,
        createdAt: batch.createdAt.toISOString(),
      });
    });
  },
  async list(db: PrivateFilesExecutor, ownerId: string, filter: WorkflowFilter) {
    const active =
      filter.unresolved === "true"
        ? exists(
            db
              .select({ id: importWorkflowItem.id })
              .from(importWorkflowItem)
              .where(
                and(
                  eq(importWorkflowItem.ownerId, ownerId),
                  eq(importWorkflowItem.batchId, importWorkflowBatch.id),
                  inArray(importWorkflowItem.status, [
                    "waiting_upload",
                    "waiting_processing",
                    "queued",
                    "running",
                    "needs_password",
                  ]),
                ),
              ),
          )
        : undefined;
    // This exact aggregate mirrors aggregateWorkflowStatus, including precedence of
    // waiting uploads, active processing, password requests and terminal mixtures.
    const status = filter.status
      ? sql`(
      select case
        when count(*) filter (where status <> 'completed') = 0 then 'completed'
        when count(*) filter (where status <> 'canceled') = 0 then 'canceled'
        when count(*) filter (where status <> 'blocked') = 0 then 'blocked'
        when bool_or(status = 'waiting_upload') then case when bool_or(status in ('running','completed','failed','blocked','needs_password','canceled')) then 'running' else 'pending' end
        when bool_or(status in ('queued','running')) then 'running'
        when bool_or(status = 'waiting_processing') then 'waiting_processing'
        when bool_or(status = 'needs_password') then 'needs_password'
        when count(*) filter (where status <> 'failed') = 0 then 'failed'
        when count(*) filter (where status not in ('completed','failed','blocked','needs_password','canceled')) = 0 then 'partial'
        when bool_or(status in ('running','completed','failed','blocked','needs_password','canceled')) then 'running'
        else 'pending' end
      from import_workflow_item where owner_id=${ownerId} and batch_id=${importWorkflowBatch.id}
    ) = ${filter.status}`
      : undefined;
    const pattern = filter.q
      ? `%${filter.q.replace(/[\\%_]/gu, (value) => `\\${value}`)}%`
      : undefined;
    const search = pattern
      ? exists(
          db
            .select({ id: importWorkflowItem.id })
            .from(importWorkflowItem)
            .innerJoin(
              fileUpload,
              and(eq(fileUpload.id, importWorkflowItem.uploadId), eq(fileUpload.ownerId, ownerId)),
            )
            .leftJoin(
              privateFile,
              and(
                eq(privateFile.id, importWorkflowItem.fileId),
                eq(privateFile.ownerId, ownerId),
                isNull(privateFile.deletedAt),
              ),
            )
            .where(
              and(
                eq(importWorkflowItem.ownerId, ownerId),
                eq(importWorkflowItem.batchId, importWorkflowBatch.id),
                or(ilike(fileUpload.fileName, pattern), ilike(privateFile.fileName, pattern)),
              ),
            ),
        )
      : undefined;
    const to = filter.createdTo ? new Date(`${filter.createdTo}T00:00:00.000Z`) : undefined;
    if (to) to.setUTCDate(to.getUTCDate() + 1);
    const where = and(
      eq(importWorkflowBatch.ownerId, ownerId),
      active,
      status,
      search,
      filter.createdFrom
        ? gte(importWorkflowBatch.createdAt, new Date(`${filter.createdFrom}T00:00:00.000Z`))
        : undefined,
      to ? lt(importWorkflowBatch.createdAt, to) : undefined,
    );
    const cursor = filter.cursor ? await this.batch(db, ownerId, filter.cursor) : undefined;
    if (filter.cursor && !cursor)
      return { items: [], total: 0, limit: filter.limit, offset: filter.offset, nextCursor: null };
    // Keep timestamp comparisons inside PostgreSQL: JS Date truncates fractional microseconds.
    // A cursor batch may leave the unresolved set while paging; its owner-scoped record still anchors the cursor.
    const cursorDate = cursor
      ? sql`(select created_at from import_workflow_batch where owner_id=${ownerId} and id=${cursor.id})`
      : undefined;
    const pageWhere = and(
      where,
      cursor && cursorDate
        ? sql`(${importWorkflowBatch.createdAt} < ${cursorDate} or (${importWorkflowBatch.createdAt} = ${cursorDate} and ${importWorkflowBatch.id} > ${cursor.id}))`
        : undefined,
    );
    const [rows, total] = await Promise.all([
      db
        .select()
        .from(importWorkflowBatch)
        .where(pageWhere)
        .orderBy(desc(importWorkflowBatch.createdAt), importWorkflowBatch.id)
        .limit(filter.limit + 1)
        .offset(filter.cursor ? 0 : filter.offset),
      db.select({ total: count() }).from(importWorkflowBatch).where(where),
    ]);
    const batches = rows.slice(0, filter.limit);
    return {
      items: await this.viewBatches(db, ownerId, batches),
      total: total[0]?.total ?? 0,
      limit: filter.limit,
      offset: filter.offset,
      nextCursor: rows.length > filter.limit ? (batches.at(-1)?.id ?? null) : null,
    };
  },
};
