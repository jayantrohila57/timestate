import type { PrivateFilesExecutor } from "@timestate/module-private-files";

import { and, count, eq, isNull } from "drizzle-orm";

import { fileCategory, privateFile } from "@timestate/packages-db";

export const taxonomyRepository = {
  async category(db: PrivateFilesExecutor, ownerId: string, fileId: string) {
    return (
      await db
        .select()
        .from(fileCategory)
        .where(and(eq(fileCategory.ownerId, ownerId), eq(fileCategory.fileId, fileId)))
        .limit(1)
    )[0];
  },
  async categoryCounts(db: PrivateFilesExecutor, ownerId: string) {
    return db
      .select({ category: fileCategory.category, count: count() })
      .from(privateFile)
      .leftJoin(
        fileCategory,
        and(eq(fileCategory.fileId, privateFile.id), eq(fileCategory.ownerId, ownerId)),
      )
      .where(and(eq(privateFile.ownerId, ownerId), isNull(privateFile.deletedAt)))
      .groupBy(fileCategory.category);
  },
  async setCategory(
    db: PrivateFilesExecutor,
    ownerId: string,
    fileId: string,
    category: string | null,
  ) {
    if (category === null)
      await db
        .delete(fileCategory)
        .where(and(eq(fileCategory.ownerId, ownerId), eq(fileCategory.fileId, fileId)));
    else
      await db
        .insert(fileCategory)
        .values({ fileId, ownerId, category })
        .onConflictDoUpdate({
          target: fileCategory.fileId,
          set: { category, updatedAt: new Date() },
          where: eq(fileCategory.ownerId, ownerId),
        });
  },
};
