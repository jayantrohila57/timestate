import type { Db } from "@timestate/packages-db";

import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

import { accountDetailsExportRecord, privacyInputs } from "../schema/auth.privacy.schema.js";
import { getAccountDetailsExport } from "./auth.privacy.repository.js";

const now = new Date("2026-12-29T00:00:00.000Z");
const prior = new Date("2026-12-28T00:00:00.000Z");
const future = new Date("2026-12-30T00:00:00.000Z");
const owner = "synthetic-owner-a";
const resource = "http://localhost:4001/api/mcp";
const sentinel = "never-export-this-synthetic-secret";

function fakeDb(resultSets: readonly unknown[][]) {
  const select = vi.fn();
  const chains = resultSets.map((rows) => {
    const chain = Object.assign(Promise.resolve(rows), {
      from: vi.fn(),
      where: vi.fn(),
      innerJoin: vi.fn(),
      leftJoin: vi.fn(),
      orderBy: vi.fn(),
      limit: vi.fn(),
    });
    for (const method of [
      chain.from,
      chain.where,
      chain.innerJoin,
      chain.leftJoin,
      chain.orderBy,
      chain.limit,
    ]) {
      method.mockReturnValue(chain);
    }
    select.mockReturnValueOnce(chain);
    return chain;
  });
  return { db: { select } as unknown as Db, select, chains };
}

function sampleData(ownerId = owner) {
  return [
    [
      {
        id: ownerId,
        name: "Synthetic user",
        email: "synthetic@example.com",
        emailVerified: true,
        createdAt: prior,
        updatedAt: now,
        password: sentinel,
      },
    ],
    [
      {
        provider: "google",
        createdAt: prior,
        updatedAt: now,
        accountId: sentinel,
        accessToken: sentinel,
      },
    ],
    [
      {
        userAgent: "Synthetic browser",
        ipAddress: "192.0.2.1",
        createdAt: prior,
        updatedAt: now,
        expiresAt: future,
        token: sentinel,
        id: sentinel,
      },
    ],
    [
      {
        id: sentinel,
        name: "Synthetic MCP client",
        clientDisabled: false,
        resourceDisabled: false,
        registrationId: "synthetic-registration",
        resourceId: "synthetic-resource",
        clientScopes: ["mcp:read", "mcp:write"],
        resourceScopes: ["mcp:read"],
        scopes: ["mcp:read", "openid"],
        createdAt: prior,
        updatedAt: now,
        clientSecret: sentinel,
      },
    ],
  ];
}

describe("account-details export", () => {
  it("exports only explicitly allowed metadata without external IDs, tokens, or passwords", async () => {
    const fake = fakeDb(sampleData());
    const result = await getAccountDetailsExport(fake.db, owner, resource, now);
    expect(result).toEqual({
      formatVersion: 1,
      dataScope: "account_details",
      generatedAt: now.toISOString(),
      profile: {
        id: owner,
        name: "Synthetic user",
        email: "synthetic@example.com",
        emailVerified: true,
        createdAt: prior.toISOString(),
        updatedAt: now.toISOString(),
      },
      connectedAccounts: [
        {
          provider: "google",
          connectedAt: prior.toISOString(),
          updatedAt: now.toISOString(),
        },
      ],
      activeSessions: [
        {
          userAgent: "Synthetic browser",
          ipAddress: "192.0.2.1",
          createdAt: prior.toISOString(),
          updatedAt: now.toISOString(),
          expiresAt: future.toISOString(),
        },
      ],
      mcpConsentScope: "configured_resource",
      mcpConsents: [
        {
          name: "Synthetic MCP client",
          status: "approved",
          scopes: ["mcp:read"],
          createdAt: prior.toISOString(),
          updatedAt: now.toISOString(),
          lastUsedAt: null,
          expiresAt: null,
        },
      ],
    });
    expect(JSON.stringify(result)).not.toContain(sentinel);
    expect(accountDetailsExportRecord.safeParse(result).success).toBe(true);
    expect(accountDetailsExportRecord.safeParse({ ...result, password: sentinel }).success).toBe(
      false,
    );
  });

  it("projects no secret columns and scopes every query to the current owner and active sessions", async () => {
    for (const identity of [owner, "synthetic-owner-b"]) {
      const fake = fakeDb(sampleData(identity));
      const record = await getAccountDetailsExport(fake.db, identity, resource, now);
      expect(record?.profile.id).toBe(identity);
      expect(fake.select).toHaveBeenCalledTimes(4);
      const names = fake.select.mock.calls.map(([selection]) => Object.keys(selection));
      expect(names[0]).toEqual(["id", "name", "email", "emailVerified", "createdAt", "updatedAt"]);
      expect(names[1]).toEqual(["provider", "createdAt", "updatedAt"]);
      expect(names[2]).toEqual(["userAgent", "ipAddress", "createdAt", "updatedAt", "expiresAt"]);
      expect(names[3]).not.toContain("clientSecret");
      expect(names.flat()).not.toContain("token");
      expect(names.flat()).not.toContain("password");
      expect(names.flat()).not.toContain("accountId");
      const filters = fake.chains.map((chain) =>
        new PgDialect().sqlToQuery(chain.where.mock.calls[0]?.[0]),
      );
      expect(filters[0]?.sql).toContain('"user"."id" =');
      expect(filters[1]?.sql).toContain('"account"."user_id" =');
      expect(filters[2]?.sql).toContain('"session"."user_id" =');
      expect(filters[2]?.sql).toContain('"session"."expires_at" >');
      expect(filters[3]?.sql).toContain('"oauth_consent"."user_id" =');
      expect(filters[3]?.sql).toContain('"oauth_consent"."resources" @>');
      expect(filters.map((filter) => filter.params[0])).toEqual(Array(4).fill(identity));
      expect(filters[2]?.params[1]).toBe(now.toISOString());
      expect(JSON.stringify(filters[3]?.params[1])).toContain(resource);
    }
  });

  it("returns no export and performs no auxiliary queries for a missing owner", async () => {
    const fake = fakeDb([[]]);
    expect(await getAccountDetailsExport(fake.db, owner, resource, now)).toBeNull();
    expect(fake.select).toHaveBeenCalledTimes(1);
  });

  it("does not accept an owner selector in the request", () => {
    expect(
      privacyInputs.exportAccountDetails.schema.safeParse({
        params: {},
        query: {},
        body: {},
      }).success,
    ).toBe(true);
    expect(
      privacyInputs.exportAccountDetails.schema.safeParse({
        params: {},
        query: {},
        body: { ownerId: "synthetic-owner-b" },
      }).success,
    ).toBe(false);
  });
});
