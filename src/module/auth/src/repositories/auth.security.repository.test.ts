import type { Db } from "@timestate/packages-db";

import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

import { connectedAccountList, deviceAuthorizationList } from "../schema/auth.security.schema.js";
import {
  authSecurityRepository,
  type GrantRow,
  summarizeConnectedAccounts,
  summarizeMcpGrant,
} from "./auth.security.repository.js";

const first = new Date("2026-12-01T00:00:00.000Z");
const last = new Date("2026-12-23T00:00:00.000Z");
const resource = "http://localhost:4001/api/mcp";
const granted: GrantRow = {
  id: "consent-row",
  name: "Synthetic client",
  clientDisabled: false,
  resourceDisabled: false,
  registrationId: "registration-row",
  resourceId: "resource-row",
  clientScopes: ["mcp:read", "mcp:write"],
  resourceScopes: ["mcp:read", "mcp:write"],
  scopes: ["mcp:read", "mcp:write", "openid"],
  createdAt: first,
  updatedAt: last,
};

function fakeDb(rows: unknown[]) {
  const selection = vi.fn();
  const where = vi.fn();
  const chain = Object.assign(Promise.resolve(rows), {
    from: vi.fn(),
    innerJoin: vi.fn(),
    leftJoin: vi.fn(),
    where,
    orderBy: vi.fn(),
  });
  for (const method of [chain.from, chain.innerJoin, chain.leftJoin, chain.where, chain.orderBy])
    method.mockReturnValue(chain);
  selection.mockReturnValue(chain);
  return { db: { select: selection } as unknown as Db, selection, where };
}

describe("read-only account security", () => {
  it("reports no synthetic connections and summarizes only persisted Google or GitHub records", () => {
    expect(summarizeConnectedAccounts([])).toEqual([]);
    const rows = [
      { provider: "google", createdAt: first, updatedAt: first },
      { provider: "google", createdAt: last, updatedAt: last },
      { provider: "github", createdAt: last, updatedAt: last },
      { provider: "credential", createdAt: first, updatedAt: last },
    ];
    expect(summarizeConnectedAccounts(rows)).toEqual([
      { provider: "google", connectedAt: first.toISOString(), updatedAt: last.toISOString() },
      { provider: "github", connectedAt: last.toISOString(), updatedAt: last.toISOString() },
    ]);
    expect(connectedAccountList.safeParse(summarizeConnectedAccounts(rows)).success).toBe(true);
  });
  it("selects no social account identifiers/passwords/tokens and parameterizes the owner filter", async () => {
    const fake = fakeDb([{ provider: "google", createdAt: first, updatedAt: last }]);
    expect(
      await authSecurityRepository.connectedAccounts(fake.db, "synthetic-owner-a"),
    ).toHaveLength(1);
    expect(Object.keys(fake.selection.mock.calls[0]?.[0])).toEqual([
      "provider",
      "createdAt",
      "updatedAt",
    ]);
    const query = new PgDialect().sqlToQuery(fake.where.mock.calls[0]?.[0]);
    expect(query.sql).toContain('"account"."user_id" =');
    expect(query.params).toEqual(["synthetic-owner-a", "google", "github"]);
  });
  it("shows actual approval and disables missing, disabled or no-longer-policy-authorized registrations", () => {
    const record = summarizeMcpGrant(granted);
    expect(record).toEqual({
      id: "consent-row",
      name: "Synthetic client",
      status: "approved",
      scopes: ["mcp:read", "mcp:write"],
      createdAt: first.toISOString(),
      updatedAt: last.toISOString(),
      lastUsedAt: null,
      expiresAt: null,
    });
    for (const override of [
      { clientDisabled: true },
      { resourceDisabled: true },
      { resourceId: null },
      { registrationId: null },
      { clientScopes: [] },
      { resourceScopes: [] },
      { scopes: ["openid"] },
    ])
      expect(summarizeMcpGrant({ ...granted, ...override }).status).toBe("disabled");
    expect(deviceAuthorizationList.safeParse([record]).success).toBe(true);
    expect(Object.keys(record)).not.toContain("clientId");
    expect(Object.keys(record)).not.toContain("resourceId");
  });
  it("queries only the authenticated owner's persisted consents for this MCP resource and never selects secrets", async () => {
    const fake = fakeDb([granted]);
    const records = await authSecurityRepository.deviceAuthorizations(
      fake.db,
      "synthetic-owner-b",
      resource,
    );
    expect(records[0]?.status).toBe("approved");
    const query = new PgDialect().sqlToQuery(fake.where.mock.calls[0]?.[0]);
    expect(query.sql).toContain('"oauth_consent"."user_id" =');
    expect(query.sql).toContain('"oauth_consent"."resources" @>');
    expect(query.params[0]).toBe("synthetic-owner-b");
    expect(JSON.stringify(query.params[1])).toContain(resource);
    expect(Object.keys(fake.selection.mock.calls[0]?.[0])).not.toContain("clientSecret");
    expect(Object.keys(fake.selection.mock.calls[0]?.[0])).not.toContain("token");
  });
});
