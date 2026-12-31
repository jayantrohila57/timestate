import type { FileListFilter } from "@timestate/module-private-files/schemas";

import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, sql } from "drizzle-orm";

import {
  type FileRow,
  type PrivateFilesExecutor,
  toFileRecord,
} from "@timestate/module-private-files";
import {
  fileCategory,
  fileTag,
  fileTagAssignment,
  privateFile,
  privateFileMetadata,
} from "@timestate/packages-db";

const activeFile = (ownerId: string) =>
  and(eq(privateFile.ownerId, ownerId), isNull(privateFile.deletedAt));
const literalLike = (name: string) => `%${name.replace(/[\\%_]/gu, (match) => `\\${match}`)}%`;

export const fileRepository = {
  async listFiles(db: PrivateFilesExecutor, ownerId: string, filter: FileListFilter) {
    const kind = sql<string>`case lower(split_part(${privateFile.fileName}, '.', -1)) when 'jpg' then 'jpeg' when 'tif' then 'tiff' else lower(split_part(${privateFile.fileName}, '.', -1)) end`;
    const sort = [];
    if (filter.sortBy === "type") sort.push(asc(kind));
    if (filter.sortBy === "size") sort.push(desc(privateFile.sizeBytes));
    const status = sql<string>`coalesce(${privateFileMetadata.status}, 'not_inspected')`;
    const tagIds = filter.tagIds ?? [];
    const tagWhere = tagIds.length
      ? sql`(select count(*) from ${fileTagAssignment} where ${fileTagAssignment.fileId}=${privateFile.id} and ${fileTagAssignment.ownerId}=${ownerId} and ${inArray(fileTagAssignment.tagId, tagIds)}) >= ${filter.tagMode === "all" ? tagIds.length : 1}`
      : undefined;
    const where = and(
      activeFile(ownerId),
      filter.folderId
        ? eq(privateFile.folderId, filter.folderId)
        : filter.root === "true"
          ? isNull(privateFile.folderId)
          : undefined,
      filter.name ? ilike(privateFile.fileName, literalLike(filter.name)) : undefined,
      filter.category === "uncategorized"
        ? isNull(fileCategory.category)
        : filter.category
          ? eq(fileCategory.category, filter.category)
          : undefined,
      filter.kind ? sql`${kind} = ${filter.kind}` : undefined,
      filter.inspectionStatus ? sql`${status} = ${filter.inspectionStatus}` : undefined,
      filter.createdFrom ? gte(privateFile.createdAt, new Date(filter.createdFrom)) : undefined,
      filter.createdTo ? lte(privateFile.createdAt, new Date(filter.createdTo)) : undefined,
      tagWhere,
    );
    const categoryJoin = and(
      eq(fileCategory.fileId, privateFile.id),
      eq(fileCategory.ownerId, ownerId),
    );
    const metadataJoin = eq(privateFileMetadata.fileId, privateFile.id);
    const [items, totals] = await Promise.all([
      db
        .select({
          file: privateFile,
          kind,
          category: fileCategory.category,
          inspectionStatus: status,
        })
        .from(privateFile)
        .leftJoin(fileCategory, categoryJoin)
        .leftJoin(privateFileMetadata, metadataJoin)
        .where(where)
        .orderBy(...sort, desc(privateFile.createdAt), privateFile.id)
        .limit(filter.limit)
        .offset(filter.offset),
      db
        .select({ total: count() })
        .from(privateFile)
        .leftJoin(fileCategory, categoryJoin)
        .leftJoin(privateFileMetadata, metadataJoin)
        .where(where),
    ]);
    const ids = items.map((item) => item.file.id);
    const tags = ids.length
      ? await db
          .select({ fileId: fileTagAssignment.fileId, id: fileTag.id, name: fileTag.name })
          .from(fileTagAssignment)
          .innerJoin(
            fileTag,
            and(eq(fileTagAssignment.tagId, fileTag.id), eq(fileTag.ownerId, ownerId)),
          )
          .where(
            and(eq(fileTagAssignment.ownerId, ownerId), inArray(fileTagAssignment.fileId, ids)),
          )
      : [];
    return {
      items: items.map((item) => ({
        ...toFileRecord(item.file),
        kind: item.kind,
        category: item.category,
        inspectionStatus: item.inspectionStatus,
        tags: tags
          .filter((t) => t.fileId === item.file.id)
          .map((t) => ({ id: t.id, name: t.name })),
      })),
      total: totals[0]?.total ?? 0,
      limit: filter.limit,
      offset: filter.offset,
    };
  },
  async updateFile(
    db: PrivateFilesExecutor,
    ownerId: string,
    id: string,
    fields: Partial<Pick<FileRow, "fileName" | "folderId" | "deletedAt" | "renameState">>,
  ) {
    return (
      await db
        .update(privateFile)
        .set({ ...fields, updatedAt: new Date() })
        .where(and(activeFile(ownerId), eq(privateFile.id, id)))
        .returning()
    )[0];
  },
};
