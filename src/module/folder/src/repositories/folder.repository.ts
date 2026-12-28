import type { ListFilter } from "@timestate/module-private-files/schemas";

import { and, count, desc, eq, ilike, isNull } from "drizzle-orm";

import {
  type FolderRow,
  type PrivateFilesExecutor,
  toFolderRecord,
} from "@timestate/module-private-files";
import { privateFile, privateFolder } from "@timestate/packages-db";

const activeFile = (ownerId: string) =>
  and(eq(privateFile.ownerId, ownerId), isNull(privateFile.deletedAt));
const activeFolder = (ownerId: string) =>
  and(eq(privateFolder.ownerId, ownerId), isNull(privateFolder.deletedAt));
const literalLike = (name: string) => `%${name.replace(/[\\%_]/gu, (match) => `\\${match}`)}%`;

export const folderRepository = {
  async listFolders(db: PrivateFilesExecutor, ownerId: string, filter: ListFilter) {
    const where = and(
      activeFolder(ownerId),
      filter.folderId
        ? eq(privateFolder.parentId, filter.folderId)
        : filter.root === "true"
          ? isNull(privateFolder.parentId)
          : undefined,
      filter.name ? ilike(privateFolder.name, literalLike(filter.name)) : undefined,
    );
    const [items, totals] = await Promise.all([
      db
        .select()
        .from(privateFolder)
        .where(where)
        .orderBy(desc(privateFolder.createdAt), privateFolder.id)
        .limit(filter.limit)
        .offset(filter.offset),
      db.select({ total: count() }).from(privateFolder).where(where),
    ]);
    return {
      items: items.map(toFolderRecord),
      total: totals[0]?.total ?? 0,
      limit: filter.limit,
      offset: filter.offset,
    };
  },
  async updateFolder(
    db: PrivateFilesExecutor,
    ownerId: string,
    id: string,
    fields: Partial<Pick<FolderRow, "name" | "parentId" | "deletedAt">>,
  ) {
    return (
      await db
        .update(privateFolder)
        .set({ ...fields, updatedAt: new Date() })
        .where(and(activeFolder(ownerId), eq(privateFolder.id, id)))
        .returning()
    )[0];
  },
  async folderEmpty(db: PrivateFilesExecutor, ownerId: string, id: string) {
    const [folders, files] = await Promise.all([
      db
        .select({ id: privateFolder.id })
        .from(privateFolder)
        .where(and(activeFolder(ownerId), eq(privateFolder.parentId, id)))
        .limit(1),
      db
        .select({ id: privateFile.id })
        .from(privateFile)
        .where(and(activeFile(ownerId), eq(privateFile.folderId, id)))
        .limit(1),
    ]);
    return folders.length === 0 && files.length === 0;
  },
};
