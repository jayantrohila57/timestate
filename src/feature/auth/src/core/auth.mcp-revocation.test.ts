import type { Db } from "@timestate/packages-db";
import type { TimestateAuth } from "./auth.server.js";

import { describe, expect, it, vi } from "vitest";

// The cryptographic verification boundary is isolated; this test checks authorization for a previously verified JWT.
vi.mock("@better-auth/mcp", () => ({
  requireMcpAuth:
    (_auth: unknown, handle: (request: Request, claims: object) => Promise<Response>) =>
    (request: Request) =>
      handle(request, {
        sub: "owner",
        sid: "session",
        azp: "client",
        jti: "existing-token",
        scope: "mcp:read",
      }),
}));

import { protectMcpBearer } from "./auth.mcp-oauth.js";

const resource = "http://localhost:4001/api/mcp";
const existingJwt = `${Buffer.from(JSON.stringify({ typ: "at+jwt" })).toString("base64url")}.claims.signature`;
function request() {
  return new Request(resource, { headers: { authorization: `Bearer ${existingJwt}` } });
}

describe("MCP revocation of previously verified JWTs", () => {
  it("checks consent on every request and denies the same JWT immediately after consent deletion", async () => {
    let consent = true;
    const select = vi.fn((fields: Record<string, unknown>) => {
      let rows: unknown[] = consent ? [{ scopes: ["mcp:read"], resources: [resource] }] : [];
      if ("banned" in fields) rows = [{ id: "owner", role: "user", banned: false }];
      else if ("clientScopes" in fields)
        rows = [
          {
            disabled: false,
            clientScopes: ["mcp:read"],
            resourceDisabled: false,
            resourceScopes: ["mcp:read"],
          },
        ];
      const chain = Object.assign(Promise.resolve(rows), {
        from: vi.fn(),
        innerJoin: vi.fn(),
        where: vi.fn(),
        limit: vi.fn(),
      });
      for (const method of [chain.from, chain.innerJoin, chain.where, chain.limit])
        method.mockReturnValue(chain);
      return chain;
    });
    const execute = vi.fn(async () => new Response("allowed"));
    const handler = protectMcpBearer(
      {} as TimestateAuth,
      { select } as unknown as Db,
      resource,
      execute,
    );
    expect((await handler(request())).status).toBe(200);
    consent = false;
    const revoked = await handler(request());
    expect(revoked.status).toBe(401);
    expect(revoked.headers.get("www-authenticate")).toContain('error="invalid_token"');
    expect(execute).toHaveBeenCalledTimes(1);
  });
});
