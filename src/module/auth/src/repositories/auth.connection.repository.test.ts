import type { Db } from "@timestate/packages-db";
import type { SQL } from "drizzle-orm";

import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

import { authConnectionRepository } from "./auth.connection.repository.js";

describe("connection repository lock", () => {
  it("takes a parameterized nonblocking transaction advisory lock before querying account state", async () => {
    const execute = vi.fn(async (_statement: SQL) => ({ rows: [{ locked: false }] }));
    const select = vi.fn();
    const transaction = vi.fn(async (perform) => perform({ execute, select }));
    const perform = vi.fn();
    const result = await authConnectionRepository.locked(
      { transaction } as unknown as Db,
      "owner-one",
      perform,
    );
    expect(result).toBeNull();
    expect(transaction).toHaveBeenCalledOnce();
    expect(execute).toHaveBeenCalledOnce();
    expect(select).not.toHaveBeenCalled();
    expect(perform).not.toHaveBeenCalled();
    const statement = execute.mock.calls[0]?.[0];
    if (!statement) throw new Error("Expected advisory lock statement");
    const query = new PgDialect().sqlToQuery(statement);
    expect(query.sql).toContain("pg_try_advisory_xact_lock(hashtextextended($1, 0))");
    expect(query.params).toEqual(["timestate:account-unlink:owner-one"]);
  });
});
