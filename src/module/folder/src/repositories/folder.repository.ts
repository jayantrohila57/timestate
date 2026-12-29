import type { ListFilter } from "@timestate/module-private-files/schemas";

import { randomUUID } from "node:crypto";

import { and, count, desc, eq, ilike, inArray, isNull } from "drizzle-orm";

import {
  type FolderRow,
  type PrivateFilesExecutor,
  privateFilesRepository,
  toFolderRecord,
} from "@timestate/module-private-files";
import { privateFile, privateFolder } from "@timestate/packages-db";

const activeFile = (ownerId: string) =>
  and(eq(privateFile.ownerId, ownerId), isNull(privateFile.deletedAt));
const activeFolder = (ownerId: string) =>
  and(eq(privateFolder.ownerId, ownerId), isNull(privateFolder.deletedAt));
const literalLike = (name: string) => `%${name.replace(/[\\%_]/gu, (match) => `\\${match}`)}%`;

const systemRoots = [
  { systemKey: "banking", name: "Banking" },
  { systemKey: "credit_borrowing", name: "Credit & Borrowing" },
  { systemKey: "retirement", name: "Retirement" },
  { systemKey: "investments", name: "Investments" },
  { systemKey: "insurance", name: "Insurance" },
  { systemKey: "payments", name: "Payments" },
] as const;

export const folderRepository = {
  async ensureSystemRoots(db: PrivateFilesExecutor, ownerId: string) {
    const activeRoots = await db
      .select({
        id: privateFolder.id,
        name: privateFolder.name,
        systemKey: privateFolder.systemKey,
      })
      .from(privateFolder)
      .where(and(activeFolder(ownerId), isNull(privateFolder.parentId)));
    const conflicts: string[] = [];
    for (const root of systemRoots) {
      if (activeRoots.some((row) => row.systemKey === root.systemKey)) continue;
      const matching = activeRoots.filter(
        (row) => row.name === root.name && row.systemKey === null,
      );
      if (matching.length > 1) {
        conflicts.push(root.systemKey);
        continue;
      }
      const existing = matching[0];
      if (existing) {
        await db
          .update(privateFolder)
          .set({ systemKey: root.systemKey })
          .where(
            and(
              activeFolder(ownerId),
              eq(privateFolder.id, existing.id),
              isNull(privateFolder.systemKey),
              isNull(privateFolder.parentId),
            ),
          );
      } else {
        await db
          .insert(privateFolder)
          .values({ ...root, id: randomUUID(), ownerId, parentId: null })
          .onConflictDoNothing({ target: [privateFolder.ownerId, privateFolder.systemKey] });
      }
    }
    await privateFilesRepository.ensureUncategorizedFolder(db, ownerId);
    return conflicts;
  },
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
    const pageIds = items.map((item) => item.id);
    const childCounts = new Map<string, number>();
    if (pageIds.length !== 0) {
      // Aggregate only active direct children of the requested owner's current page.
      const [folders, files] = await Promise.all([
        db
          .select({ parentId: privateFolder.parentId, total: count() })
          .from(privateFolder)
          .where(and(activeFolder(ownerId), inArray(privateFolder.parentId, pageIds)))
          .groupBy(privateFolder.parentId),
        db
          .select({ parentId: privateFile.folderId, total: count() })
          .from(privateFile)
          .where(and(activeFile(ownerId), inArray(privateFile.folderId, pageIds)))
          .groupBy(privateFile.folderId),
      ]);
      for (const row of [...folders, ...files]) {
        if (row.parentId !== null) {
          childCounts.set(row.parentId, (childCounts.get(row.parentId) ?? 0) + row.total);
        }
      }
    }
    return {
      items: items.map((item) => ({
        ...toFolderRecord(item),
        childItemCount: childCounts.get(item.id) ?? 0,
      })),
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
        .where(
          and(activeFolder(ownerId), eq(privateFolder.id, id), isNull(privateFolder.systemKey)),
        )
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
