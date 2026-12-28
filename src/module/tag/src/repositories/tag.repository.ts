import type { PrivateFilesExecutor } from "@timestate/module-private-files";

import { and, asc, eq, inArray } from "drizzle-orm";

import { fileTag, fileTagAssignment } from "@timestate/packages-db";

export type TagRow = typeof fileTag.$inferSelect;
export function toTag(row: TagRow) {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
export const taxonomyRepository = {
  tags(db: PrivateFilesExecutor, ownerId: string) {
    return db
      .select()
      .from(fileTag)
      .where(eq(fileTag.ownerId, ownerId))
      .orderBy(asc(fileTag.normalizedName))
      .limit(1000);
  },
  async tag(db: PrivateFilesExecutor, ownerId: string, id: string) {
    return (
      await db
        .select()
        .from(fileTag)
        .where(and(eq(fileTag.ownerId, ownerId), eq(fileTag.id, id)))
        .limit(1)
    )[0];
  },
  async findName(db: PrivateFilesExecutor, ownerId: string, name: string) {
    return (
      await db
        .select()
        .from(fileTag)
        .where(and(eq(fileTag.ownerId, ownerId), eq(fileTag.normalizedName, name)))
        .limit(1)
    )[0];
  },
  async createTag(db: PrivateFilesExecutor, row: typeof fileTag.$inferInsert) {
    return (await db.insert(fileTag).values(row).returning())[0];
  },
  async updateTag(
    db: PrivateFilesExecutor,
    ownerId: string,
    id: string,
    name: string,
    normalizedName: string,
  ) {
    return (
      await db
        .update(fileTag)
        .set({ name, normalizedName, updatedAt: new Date() })
        .where(and(eq(fileTag.ownerId, ownerId), eq(fileTag.id, id)))
        .returning()
    )[0];
  },
  async deleteTag(db: PrivateFilesExecutor, ownerId: string, id: string) {
    return (
      await db
        .delete(fileTag)
        .where(and(eq(fileTag.ownerId, ownerId), eq(fileTag.id, id)))
        .returning()
    )[0];
  },
  async tagsForFile(db: PrivateFilesExecutor, ownerId: string, fileId: string) {
    const rows = await db
      .select({ tag: fileTag })
      .from(fileTagAssignment)
      .innerJoin(
        fileTag,
        and(eq(fileTagAssignment.tagId, fileTag.id), eq(fileTag.ownerId, ownerId)),
      )
      .where(and(eq(fileTagAssignment.ownerId, ownerId), eq(fileTagAssignment.fileId, fileId)))
      .orderBy(asc(fileTag.normalizedName));
    return rows.map((row) => toTag(row.tag));
  },
  async ownedTags(db: PrivateFilesExecutor, ownerId: string, ids: string[]) {
    if (!ids.length) return [];
    return db
      .select({ id: fileTag.id })
      .from(fileTag)
      .where(and(eq(fileTag.ownerId, ownerId), inArray(fileTag.id, ids)));
  },
  async replaceTags(db: PrivateFilesExecutor, ownerId: string, fileId: string, ids: string[]) {
    await db
      .delete(fileTagAssignment)
      .where(and(eq(fileTagAssignment.ownerId, ownerId), eq(fileTagAssignment.fileId, fileId)));
    if (ids.length)
      await db.insert(fileTagAssignment).values(ids.map((tagId) => ({ fileId, ownerId, tagId })));
  },
};
