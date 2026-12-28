import type { MetadataResult } from "../schema/metadata.schema.js";

import { and, eq } from "drizzle-orm";

import { type Db, privateFileMetadata } from "@timestate/packages-db";

export const metadataRepository = {
  async get(db: Db, id: string) {
    return (
      await db.select().from(privateFileMetadata).where(eq(privateFileMetadata.fileId, id)).limit(1)
    )[0];
  },
  async begin(
    db: Db,
    input: { fileId: string; sha256Hex: string; kind: string; attemptId: string },
  ) {
    return db
      .insert(privateFileMetadata)
      .values({ ...input, status: "inspecting", details: {} })
      .onConflictDoUpdate({
        target: privateFileMetadata.fileId,
        set: {
          kind: input.kind,
          status: "inspecting",
          attemptId: input.attemptId,
          details: {},
          updatedAt: new Date(),
        },
      })
      .returning();
  },
  async finish(db: Db, id: string, attemptId: string, result: MetadataResult) {
    await db
      .update(privateFileMetadata)
      .set({ status: result.status, details: result.details, updatedAt: new Date() })
      .where(and(eq(privateFileMetadata.fileId, id), eq(privateFileMetadata.attemptId, attemptId)));
  },
};
