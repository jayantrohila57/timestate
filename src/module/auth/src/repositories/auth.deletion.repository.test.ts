import type { Db } from "@timestate/packages-db";
import type { SQL } from "drizzle-orm";

import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

import {
  accountDeletionRequest,
  fileUpload,
  fileUploadChunk,
  privateFile,
  privateFolder,
} from "@timestate/packages-db";

import { accountDeletionRepository as repository } from "./auth.deletion.repository.js";

const now = new Date("2026-12-29T10:00:00.000Z");
const ownerId = "synthetic-owner";
const id = "c45a9db2-bd58-4b63-aaca-27ddd389f301";
const row = { ownerId, id, requestedAt: now, canceledAt: null };
const dialect = new PgDialect();

describe("account deletion database requests", () => {
  it("scopes every inventory query to owner, including chunk ownership via upload join", async () => {
    const where = vi
      .fn()
      .mockResolvedValueOnce([row])
      .mockResolvedValue([{ total: 2 }]);
    const innerJoin = vi.fn(() => ({ where }));
    const from = vi.fn(() => ({ where, innerJoin }));
    const db = { select: vi.fn(() => ({ from })) } as unknown as Db;
    expect(await repository.overview(db, ownerId)).toMatchObject({
      request: { id, status: "pending" },
      inventory: { fileRecords: 2, folderRecords: 2, uploadRecords: 2, uploadChunkRecords: 2 },
    });
    expect(from.mock.calls).toEqual([
      [accountDeletionRequest],
      [privateFile],
      [privateFolder],
      [fileUpload],
      [fileUploadChunk],
    ]);
    expect(innerJoin).toHaveBeenCalledWith(fileUpload, expect.anything());
    expect(where).toHaveBeenCalledTimes(5);
    for (const [predicate] of where.mock.calls) {
      const compiled = dialect.sqlToQuery(predicate as SQL);
      expect(compiled.sql).toContain('"owner_id"');
      expect(compiled.params).toEqual([ownerId]);
    }
  });
  it("uses atomic owner-conflict update preserving pending IDs and timestamps", async () => {
    const returning = vi.fn().mockResolvedValue([row]);
    const onConflictDoUpdate = vi.fn(
      (_config: { target: unknown; set: { id: SQL; requestedAt: SQL; canceledAt: null } }) => ({
        returning,
      }),
    );
    const values = vi.fn((_value: unknown) => ({ onConflictDoUpdate }));
    const insert = vi.fn((_table: unknown) => ({ values }));
    const db = { insert } as unknown as Db;
    expect(await repository.request(db, ownerId, now)).toMatchObject({
      id,
      status: "pending",
      requestedAt: now.toISOString(),
    });
    expect(insert).toHaveBeenCalledWith(accountDeletionRequest);
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ ownerId, requestedAt: now, canceledAt: null }),
    );
    const config = onConflictDoUpdate.mock.calls[0]?.[0];
    if (!config) throw new Error("Expected conditional upsert");
    expect(config.target).toBe(accountDeletionRequest.ownerId);
    expect(dialect.sqlToQuery(config.set.id).sql).toContain(
      'case when "account_deletion_request"."canceled_at" is not null then excluded.id else "account_deletion_request"."id" end',
    );
    expect(dialect.sqlToQuery(config.set.requestedAt).sql).toContain(
      'case when "account_deletion_request"."canceled_at" is not null then excluded.requested_at else "account_deletion_request"."requested_at" end',
    );
    expect(config.set.canceledAt).toBeNull();
  });
  it("cancels with an owner, matching request id, and pending status predicate; no deletes", async () => {
    const returning = vi
      .fn()
      .mockResolvedValueOnce([{ ...row, canceledAt: now }])
      .mockResolvedValueOnce([]);
    const where = vi.fn((_predicate: SQL) => ({ returning }));
    const set = vi.fn((_value: unknown) => ({ where }));
    const update = vi.fn((_table: unknown) => ({ set }));
    const db = { update } as unknown as Db;
    expect(await repository.cancel(db, ownerId, id, now)).toMatchObject({ id, status: "canceled" });
    expect(await repository.cancel(db, ownerId, id, now)).toBeNull();
    expect(update).toHaveBeenCalledWith(accountDeletionRequest);
    expect(set).toHaveBeenCalledWith({ canceledAt: now });
    const predicate = where.mock.calls[0]?.[0];
    if (!predicate) throw new Error("Expected cancel predicate");
    const compiled = dialect.sqlToQuery(predicate);
    expect(compiled.sql).toContain('"owner_id" = $1');
    expect(compiled.sql).toContain('"id" = $2');
    expect(compiled.sql).toContain('"canceled_at" is null');
    expect(compiled.params).toEqual([ownerId, id]);
  });
});
