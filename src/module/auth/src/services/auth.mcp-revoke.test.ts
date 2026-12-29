import type { Db } from "@timestate/packages-db";
import type { SQL } from "drizzle-orm";

import { getTableName } from "drizzle-orm";
import { PgDialect, type PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

import { revokeMcpAuthorization } from "./auth.mcp-revoke.js";

const resource = "http://localhost:4001/api/mcp";
const owner = "synthetic-owner";
const consentId = "synthetic-consent";
const clientId = "synthetic-client";
const refreshId = "synthetic-refresh";
const scope = ["mcp:read"];
const token = { resources: [resource], scopes: scope };

function syntheticDb(results: unknown[][]) {
  const statements: { table: string; predicate: SQL }[] = [];
  const deletions: { table: string; predicate: SQL }[] = [];
  const tx = {
    execute: vi.fn().mockResolvedValue(undefined),
    select: vi.fn(() => {
      const chain = { from: vi.fn(), where: vi.fn(), for: vi.fn(), limit: vi.fn() };
      const value = results.shift() ?? [];
      chain.from.mockImplementation((table: PgTable) => {
        chain.where.mockImplementation((predicate: SQL) => {
          statements.push({ table: getTableName(table), predicate });
          return chain;
        });
        return chain;
      });
      chain.for.mockResolvedValue(value);
      chain.limit.mockResolvedValue(value);
      return chain;
    }),
    delete: vi.fn((table: PgTable) => ({
      where: vi.fn((predicate: SQL) => {
        deletions.push({ table: getTableName(table), predicate });
        return Promise.resolve();
      }),
    })),
  };
  let committed = false;
  let rolledBack = false;
  const db = {
    transaction: vi.fn(async (run: (input: typeof tx) => Promise<unknown>) => {
      try {
        const result = await run(tx);
        committed = true;
        return result;
      } catch (error) {
        rolledBack = true;
        throw error;
      }
    }),
  } as unknown as Db;
  return {
    db,
    statements,
    deletions,
    get committed() {
      return committed;
    },
    get rolledBack() {
      return rolledBack;
    },
  };
}
const params = (predicate: SQL) => new PgDialect().sqlToQuery(predicate).params;

describe("owner-scoped MCP consent revocation", () => {
  it("deletes only current-resource credentials and consent in one transaction", async () => {
    const fake = syntheticDb([
      [{ clientId }],
      [{ resources: [resource] }],
      [
        { id: refreshId, ...token },
        { id: "unrelated", resources: ["https://other.example"], scopes: ["openid"] },
      ],
      [token],
      [],
      [],
    ]);
    expect(await revokeMcpAuthorization(fake.db, owner, consentId, resource)).toMatchObject({
      status: "success",
    });
    expect(fake.committed).toBe(true);
    expect(fake.deletions.map((x) => x.table)).toEqual([
      "oauth_access_token",
      "oauth_refresh_token",
      "oauth_consent",
    ]);
    for (const entry of fake.deletions) {
      const values = params(entry.predicate);
      expect(values).toContain(owner);
      expect(values).toContain(clientId);
      expect(JSON.stringify(values)).toContain(resource);
      expect(values).not.toContain("unrelated");
    }
    const [first] = fake.statements;
    if (!first) throw new Error("Missing owner lookup");
    expect(params(first.predicate)).toContain(consentId);
    expect(params(first.predicate)).toContain(owner);
  });
  it("does not identify or alter a foreign or missing consent", async () => {
    const fake = syntheticDb([[]]);
    expect(await revokeMcpAuthorization(fake.db, owner, "foreign-consent", resource)).toMatchObject(
      { status: "failed", error: { code: "NOT_FOUND" } },
    );
    expect(fake.deletions).toHaveLength(0);
  });
  it("rejects mixed-resource or ambiguous consent/token data without committing any deletion", async () => {
    for (const records of [
      [[{ clientId }], [{ resources: [resource, "https://other.example"] }]],
      [
        [{ clientId }],
        [{ resources: [resource] }],
        [{ id: refreshId, resources: [resource, "https://other.example"], scopes: scope }],
        [],
      ],
      [[{ clientId }], [{ resources: [resource] }], [], [{ resources: null, scopes: scope }]],
    ]) {
      const fake = syntheticDb(records);
      expect(await revokeMcpAuthorization(fake.db, owner, consentId, resource)).toMatchObject({
        status: "failed",
        error: { code: "VALIDATION_FAILED" },
      });
      expect(fake.rolledBack).toBe(true);
      expect(fake.deletions).toHaveLength(0);
    }
  });
  it("rolls back the entire revoke if a refresh token has an unrelated remaining child", async () => {
    const fake = syntheticDb([
      [{ clientId }],
      [{ resources: [resource] }],
      [{ id: refreshId, ...token }],
      [token],
      [{ id: "other-child" }],
    ]);
    expect(await revokeMcpAuthorization(fake.db, owner, consentId, resource)).toMatchObject({
      status: "failed",
      error: { code: "VALIDATION_FAILED" },
    });
    expect(fake.rolledBack).toBe(true);
    expect(fake.committed).toBe(false);
    expect(fake.deletions.map((x) => x.table)).toEqual(["oauth_access_token"]);
  });
});
