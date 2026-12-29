import type { Db } from "@timestate/packages-db";
import type {
  AccountDeletionOverview,
  AccountDeletionRequestRecord,
} from "../schema/auth.deletion.schema.js";

import { randomUUID } from "node:crypto";

import { and, count, eq, isNull, sql } from "drizzle-orm";

import {
  accountDeletionRequest,
  fileUpload,
  fileUploadChunk,
  privateFile,
  privateFolder,
} from "@timestate/packages-db";

type Row = typeof accountDeletionRequest.$inferSelect;
function record(row: Row): AccountDeletionRequestRecord {
  return {
    id: row.id,
    status: row.canceledAt ? "canceled" : "pending",
    requestedAt: row.requestedAt.toISOString(),
    canceledAt: row.canceledAt?.toISOString() ?? null,
  };
}
export type AccountDeletionRepository = {
  overview(
    db: Db,
    ownerId: string,
  ): Promise<Pick<AccountDeletionOverview, "request" | "inventory">>;
  request(db: Db, ownerId: string, now: Date): Promise<AccountDeletionRequestRecord>;
  cancel(
    db: Db,
    ownerId: string,
    id: string,
    now: Date,
  ): Promise<AccountDeletionRequestRecord | null>;
};
export const accountDeletionRepository: AccountDeletionRepository = {
  async overview(db, ownerId) {
    // Totals include soft-deleted rows: the preview is a database record snapshot, not a storage scan.
    const request = await db
      .select()
      .from(accountDeletionRequest)
      .where(eq(accountDeletionRequest.ownerId, ownerId));
    const file = await db
      .select({ total: count() })
      .from(privateFile)
      .where(eq(privateFile.ownerId, ownerId));
    const folder = await db
      .select({ total: count() })
      .from(privateFolder)
      .where(eq(privateFolder.ownerId, ownerId));
    const upload = await db
      .select({ total: count() })
      .from(fileUpload)
      .where(eq(fileUpload.ownerId, ownerId));
    const chunk = await db
      .select({ total: count() })
      .from(fileUploadChunk)
      .innerJoin(fileUpload, eq(fileUploadChunk.uploadId, fileUpload.id))
      .where(eq(fileUpload.ownerId, ownerId));
    return {
      request: request[0] ? record(request[0]) : null,
      inventory: {
        fileRecords: file[0]?.total ?? 0,
        folderRecords: folder[0]?.total ?? 0,
        uploadRecords: upload[0]?.total ?? 0,
        uploadChunkRecords: chunk[0]?.total ?? 0,
      },
    };
  },
  async request(db, ownerId, now) {
    // Atomic owner-keyed idempotent update. A re-request after cancellation uses a new ID;
    // a stale tab cannot then cancel the new request using its old ID.
    const rows = await db
      .insert(accountDeletionRequest)
      .values({ ownerId, id: randomUUID(), requestedAt: now, canceledAt: null })
      .onConflictDoUpdate({
        target: accountDeletionRequest.ownerId,
        set: {
          id: sql`case when ${accountDeletionRequest.canceledAt} is not null then excluded.id else ${accountDeletionRequest.id} end`,
          requestedAt: sql`case when ${accountDeletionRequest.canceledAt} is not null then excluded.requested_at else ${accountDeletionRequest.requestedAt} end`,
          canceledAt: null,
        },
      })
      .returning();
    const row = rows[0];
    if (!row) throw new Error("Account deletion request unavailable");
    return record(row);
  },
  async cancel(db, ownerId, id, now) {
    const rows = await db
      .update(accountDeletionRequest)
      .set({ canceledAt: now })
      .where(
        and(
          eq(accountDeletionRequest.ownerId, ownerId),
          eq(accountDeletionRequest.id, id),
          isNull(accountDeletionRequest.canceledAt),
        ),
      )
      .returning();
    return rows[0] ? record(rows[0]) : null;
  },
};
