import type { PrivateFilesExecutor } from "@timestate/module-private-files";

import { and, asc, count, desc, eq } from "drizzle-orm";

import { fileUpload, fileUploadChunk } from "@timestate/packages-db";

import { type UploadFilter, uploadRecord } from "../schema/upload.schema.js";

type UploadRow = typeof fileUpload.$inferSelect;
export function toUpload(row: UploadRow) {
  return uploadRecord.parse({
    id: row.id,
    fileName: row.fileName,
    mimeType: row.mimeType,
    folderId: row.folderId,
    fileId: row.fileId,
    deduplicated: row.deduplicated,
    totalBytes: row.totalBytes,
    receivedBytes: row.receivedBytes,
    percentage: Math.min(100, Math.floor((row.receivedBytes / row.totalBytes) * 100)),
    status: row.status,
    sha256Hex: row.sha256Hex,
    errorCode: row.errorCode,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}
export const uploadRepository = {
  async find(db: PrivateFilesExecutor, ownerId: string, id: string) {
    return (
      await db
        .select()
        .from(fileUpload)
        .where(and(eq(fileUpload.ownerId, ownerId), eq(fileUpload.id, id)))
        .limit(1)
    )[0];
  },
  async byKey(db: PrivateFilesExecutor, ownerId: string, key: string) {
    return (
      await db
        .select()
        .from(fileUpload)
        .where(and(eq(fileUpload.ownerId, ownerId), eq(fileUpload.idempotencyKey, key)))
        .limit(1)
    )[0];
  },
  async insert(db: PrivateFilesExecutor, row: typeof fileUpload.$inferInsert) {
    const value = (await db.insert(fileUpload).values(row).returning())[0];
    if (!value) throw new Error("Upload session insert returned no row");
    return value;
  },
  async update(
    db: PrivateFilesExecutor,
    ownerId: string,
    id: string,
    fields: Partial<
      Pick<UploadRow, "status" | "receivedBytes" | "fileId" | "errorCode" | "deduplicated">
    >,
  ) {
    const row = (
      await db
        .update(fileUpload)
        .set({ ...fields, updatedAt: new Date() })
        .where(and(eq(fileUpload.ownerId, ownerId), eq(fileUpload.id, id)))
        .returning()
    )[0];
    if (!row) throw new Error("Upload session update returned no row");
    return row;
  },
  async getChunk(db: PrivateFilesExecutor, id: string, index: number) {
    return (
      await db
        .select()
        .from(fileUploadChunk)
        .where(and(eq(fileUploadChunk.uploadId, id), eq(fileUploadChunk.index, index)))
        .limit(1)
    )[0];
  },
  chunks(db: PrivateFilesExecutor, id: string) {
    return db
      .select()
      .from(fileUploadChunk)
      .where(eq(fileUploadChunk.uploadId, id))
      .orderBy(asc(fileUploadChunk.index));
  },
  insertChunk(db: PrivateFilesExecutor, data: typeof fileUploadChunk.$inferInsert) {
    return db.insert(fileUploadChunk).values(data);
  },
  async list(db: PrivateFilesExecutor, ownerId: string, filter: UploadFilter) {
    const where = and(
      eq(fileUpload.ownerId, ownerId),
      filter.status ? eq(fileUpload.status, filter.status) : undefined,
    );
    const [rows, total] = await Promise.all([
      db
        .select()
        .from(fileUpload)
        .where(where)
        .orderBy(desc(fileUpload.createdAt), fileUpload.id)
        .limit(filter.limit)
        .offset(filter.offset),
      db.select({ total: count() }).from(fileUpload).where(where),
    ]);
    return {
      items: rows.map(toUpload),
      total: total[0]?.total ?? 0,
      limit: filter.limit,
      offset: filter.offset,
    };
  },
};
