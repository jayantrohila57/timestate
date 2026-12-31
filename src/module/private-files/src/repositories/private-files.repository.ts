import type { FileRecord, FolderRecord } from "../schema/private-files.schema.js";

import { randomUUID } from "node:crypto";

import { and, asc, eq, isNull, sql } from "drizzle-orm";

import {
  type Database,
  type Db,
  fileCategory,
  privateFile,
  privateFolder,
  ragDocument,
} from "@timestate/packages-db";
import { withSafeSpan } from "@timestate/packages-logger";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type PrivateFilesExecutor = Db | Tx;
export type FileRow = typeof privateFile.$inferSelect;
export type FolderRow = typeof privateFolder.$inferSelect;
const activeFile = (ownerId: string) =>
  and(eq(privateFile.ownerId, ownerId), isNull(privateFile.deletedAt));
const activeFolder = (ownerId: string) =>
  and(eq(privateFolder.ownerId, ownerId), isNull(privateFolder.deletedAt));

export function toFileRecord(row: FileRow): FileRecord {
  return {
    id: row.id,
    ownerId: row.ownerId,
    folderId: row.folderId,
    fileName: row.fileName,
    ...(row.renameState === "auto" && row.originalFileName && row.originalFileName !== row.fileName
      ? { originalFileName: row.originalFileName }
      : {}),
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    sha256Hex: row.sha256Hex,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
export function toFolderRecord(row: FolderRow): FolderRecord {
  return {
    id: row.id,
    ownerId: row.ownerId,
    parentId: row.parentId,
    name: row.name,
    systemKey: row.systemKey,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const privateFilesRepository = {
  // Serialize tree mutations by owner; readers are naturally scoped by owner ID.
  transaction<T>(database: Database, ownerId: string, run: (tx: Tx) => Promise<T>): Promise<T> {
    return withSafeSpan("db.owner_transaction", { module: "db" }, () =>
      database.db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${ownerId}))`);
        return run(tx);
      }),
    );
  },
  async ensureUncategorizedFolder(db: PrivateFilesExecutor, ownerId: string) {
    const where = and(activeFolder(ownerId), eq(privateFolder.systemKey, "uncategorized"));
    const existing = (
      await db.select({ id: privateFolder.id }).from(privateFolder).where(where)
    )[0];
    if (existing) return existing.id;
    // The system identity is separate from a user-created folder with a matching name.
    await db
      .insert(privateFolder)
      .values({
        id: randomUUID(),
        ownerId,
        name: "Uncategorized",
        parentId: null,
        systemKey: "uncategorized",
      })
      .onConflictDoNothing({ target: [privateFolder.ownerId, privateFolder.systemKey] });
    const created = (await db.select({ id: privateFolder.id }).from(privateFolder).where(where))[0];
    if (!created) throw new Error("Uncategorized system folder not provisioned");
    return created.id;
  },
  async findFile(db: PrivateFilesExecutor, ownerId: string, id: string) {
    return (
      await db
        .select()
        .from(privateFile)
        .where(and(activeFile(ownerId), eq(privateFile.id, id)))
        .limit(1)
    )[0];
  },
  /** Return only active records owned by this account with the exact content digest and size.
   * Prefer an already organized/indexed copy when historical duplicates exist. */
  async findContentMatches(
    db: PrivateFilesExecutor,
    ownerId: string,
    hash: string,
    sizeBytes: number,
  ): Promise<FileRow[]> {
    const rows = await db
      .select({ file: privateFile })
      .from(privateFile)
      .leftJoin(
        ragDocument,
        and(
          eq(ragDocument.fileId, privateFile.id),
          eq(ragDocument.ownerId, ownerId),
          eq(ragDocument.sourceHash, privateFile.sha256Hex),
        ),
      )
      .leftJoin(
        fileCategory,
        and(eq(fileCategory.fileId, privateFile.id), eq(fileCategory.ownerId, ownerId)),
      )
      .where(
        and(
          activeFile(ownerId),
          eq(privateFile.sha256Hex, hash),
          eq(privateFile.sizeBytes, sizeBytes),
        ),
      )
      .orderBy(
        sql`case when ${ragDocument.fileId} is not null and ${fileCategory.fileId} is not null then 0 when ${ragDocument.fileId} is not null then 1 else 2 end`,
        asc(privateFile.createdAt),
        asc(privateFile.id),
      )
      .limit(5);
    return rows.map(({ file }) => file);
  },
  async findFolder(db: PrivateFilesExecutor, ownerId: string, id: string) {
    return (
      await db
        .select()
        .from(privateFolder)
        .where(and(activeFolder(ownerId), eq(privateFolder.id, id)))
        .limit(1)
    )[0];
  },
  async insertFolder(db: PrivateFilesExecutor, row: typeof privateFolder.$inferInsert) {
    const created = (await db.insert(privateFolder).values(row).returning())[0];
    if (!created) throw new Error("Folder insert returned no row");
    return created;
  },
  async insertFile(db: PrivateFilesExecutor, row: typeof privateFile.$inferInsert) {
    const created = (
      await db
        .insert(privateFile)
        .values({ ...row, originalFileName: row.fileName, renameState: "pending" })
        .returning()
    )[0];
    if (!created) throw new Error("File insert returned no row");
    return created;
  },
};
