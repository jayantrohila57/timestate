import type { RpcUser } from "@timestate/packages-rpc";
import type { TimestateAuth } from "./auth.server.js";

import { requireMcpAuth } from "@better-auth/mcp";
import {
  oauthProviderAuthServerMetadata,
  verifyOAuthQueryParams,
} from "@better-auth/oauth-provider";
import { and, eq, gt } from "drizzle-orm";

import {
  authSession,
  authUser,
  type Db,
  oauthClient,
  oauthClientResource,
  oauthConsent,
  oauthResource,
} from "@timestate/packages-db";

import { parseBetterAuthRoles } from "./auth.roles.js";

export const mcpScopes = ["mcp:read", "mcp:write", "mcp:admin"] as const;
export function mcpResource(baseUrl: string) {
  return new URL("/api/mcp", baseUrl).href;
}
export { oauthProviderAuthServerMetadata, verifyOAuthQueryParams };
export type McpOAuthIdentity = { user: RpcUser; scopes: readonly string[] };
export function mcpAuthChallenge(resource: string, invalid = false) {
  const u = new URL(resource);
  const metadata = `${u.origin}/.well-known/oauth-protected-resource${u.pathname}`;
  return Response.json(
    {
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32001,
        message: invalid ? "Invalid or revoked MCP access token." : "MCP authorization required.",
      },
    },
    {
      status: 401,
      headers: {
        "WWW-Authenticate": `Bearer resource_metadata="${metadata}", scope="mcp:read"${invalid ? ', error="invalid_token"' : ""}`,
        "Cache-Control": "no-store",
      },
    },
  );
}
/** Verify signature/issuer/audience/expiry with Better Auth, then require a live, consented user session. */
export function protectMcpBearer(
  auth: TimestateAuth,
  db: Db,
  resource: string,
  handle: (request: Request, identity: McpOAuthIdentity) => Promise<Response>,
) {
  return requireMcpAuth(
    auth,
    async (request, claims) => {
      const { sub, sid, azp, jti, scope } = claims;
      const token = request.headers.get("authorization")?.split(/\s+/u)[1];
      const encoded = token?.split(".")[0];
      let tokenType: unknown;
      try {
        if (encoded) tokenType = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")).typ;
      } catch {
        /* Invalid header */
      }
      if (
        tokenType !== "at+jwt" ||
        typeof sub !== "string" ||
        typeof sid !== "string" ||
        typeof azp !== "string" ||
        typeof jti !== "string" ||
        typeof scope !== "string"
      )
        return mcpAuthChallenge(resource, true);
      const [active] = await db
        .select({ id: authUser.id, role: authUser.role, banned: authUser.banned })
        .from(authSession)
        .innerJoin(authUser, eq(authSession.userId, authUser.id))
        .where(
          and(eq(authSession.id, sid), eq(authUser.id, sub), gt(authSession.expiresAt, new Date())),
        )
        .limit(1);
      if (!active || active.banned) return mcpAuthChallenge(resource, true);
      const [client] = await db
        .select({
          disabled: oauthClient.disabled,
          clientScopes: oauthClient.scopes,
          resourceDisabled: oauthResource.disabled,
          resourceScopes: oauthResource.allowedScopes,
        })
        .from(oauthClient)
        .innerJoin(oauthClientResource, eq(oauthClient.clientId, oauthClientResource.clientId))
        .innerJoin(oauthResource, eq(oauthClientResource.resourceId, oauthResource.identifier))
        .where(and(eq(oauthClient.clientId, azp), eq(oauthClientResource.resourceId, resource)))
        .limit(1);
      if (!client || client.disabled || client.resourceDisabled)
        return mcpAuthChallenge(resource, true);
      const scopes = scope.split(/\s+/u).filter(Boolean);
      if (
        scopes.some(
          (s) =>
            (client.clientScopes && !client.clientScopes.includes(s)) ||
            (client.resourceScopes && !client.resourceScopes.includes(s)),
        )
      )
        return mcpAuthChallenge(resource, true);
      const consents = await db
        .select({ scopes: oauthConsent.scopes, resources: oauthConsent.resources })
        .from(oauthConsent)
        .where(and(eq(oauthConsent.userId, sub), eq(oauthConsent.clientId, azp)));
      if (
        !consents.some(
          (c) => c.resources?.includes(resource) && scopes.every((s) => c.scopes.includes(s)),
        )
      )
        return mcpAuthChallenge(resource, true);
      return handle(request, {
        user: { id: active.id, roles: parseBetterAuthRoles(active.role) },
        scopes,
      });
    },
    { resource, requiredScopes: ["mcp:read"], challengeScopes: ["mcp:read"] },
  );
}
