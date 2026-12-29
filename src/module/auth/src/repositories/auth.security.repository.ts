import type { Db } from "@timestate/packages-db";
import type {
  ConnectedAccountRecord,
  DeviceAuthorizationRecord,
} from "../schema/auth.security.schema.js";

import { and, arrayContains, desc, eq, inArray } from "drizzle-orm";

import {
  authAccount,
  oauthClient,
  oauthClientResource,
  oauthConsent,
  oauthResource,
} from "@timestate/packages-db";

const socialProviders = ["google", "github"] as const;
const mcpScopes = ["mcp:read", "mcp:write", "mcp:admin"] as const;
export function summarizeConnectedAccounts(
  rows: readonly { provider: string; createdAt: Date; updatedAt: Date }[],
): ConnectedAccountRecord[] {
  return socialProviders.flatMap((provider) => {
    const accounts = rows.filter((row) => row.provider === provider);
    if (!accounts.length) return [];
    return [
      {
        provider,
        connectedAt: new Date(
          Math.min(...accounts.map((row) => row.createdAt.getTime())),
        ).toISOString(),
        updatedAt: new Date(
          Math.max(...accounts.map((row) => row.updatedAt.getTime())),
        ).toISOString(),
      },
    ];
  });
}
export type GrantRow = {
  id: string;
  name: string | null;
  clientDisabled: boolean | null;
  resourceDisabled: boolean | null;
  registrationId: string | null;
  resourceId: string | null;
  clientScopes: string[] | null;
  resourceScopes: string[] | null;
  scopes: string[];
  createdAt: Date;
  updatedAt: Date;
};
export function summarizeMcpGrant(row: GrantRow): DeviceAuthorizationRecord {
  // Approval is a consent record, not proof that access/refresh credentials still exist or are usable.
  const scopes = mcpScopes.filter((scope) => row.scopes.includes(scope));
  const canRead =
    scopes.includes("mcp:read") &&
    (!row.clientScopes || row.clientScopes.includes("mcp:read")) &&
    (!row.resourceScopes || row.resourceScopes.includes("mcp:read"));
  const approved = Boolean(
    row.registrationId && row.resourceId && !row.clientDisabled && !row.resourceDisabled && canRead,
  );
  return {
    id: row.id,
    name: row.name?.trim() || "MCP application",
    status: approved ? "approved" : "disabled",
    scopes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    lastUsedAt: null,
    expiresAt: null,
  };
}
export const authSecurityRepository = {
  async connectedAccounts(db: Db, ownerId: string) {
    const rows = await db
      .select({
        provider: authAccount.providerId,
        createdAt: authAccount.createdAt,
        updatedAt: authAccount.updatedAt,
      })
      .from(authAccount)
      .where(
        and(eq(authAccount.userId, ownerId), inArray(authAccount.providerId, socialProviders)),
      );
    return summarizeConnectedAccounts(rows);
  },
  async deviceAuthorizations(db: Db, ownerId: string, resource: string) {
    const rows = await db
      .select({
        id: oauthConsent.id,
        name: oauthClient.name,
        clientDisabled: oauthClient.disabled,
        resourceDisabled: oauthResource.disabled,
        registrationId: oauthClientResource.id,
        resourceId: oauthResource.id,
        clientScopes: oauthClient.scopes,
        resourceScopes: oauthResource.allowedScopes,
        scopes: oauthConsent.scopes,
        createdAt: oauthConsent.createdAt,
        updatedAt: oauthConsent.updatedAt,
      })
      .from(oauthConsent)
      .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
      .leftJoin(
        oauthClientResource,
        and(
          eq(oauthClientResource.clientId, oauthClient.clientId),
          eq(oauthClientResource.resourceId, resource),
        ),
      )
      .leftJoin(oauthResource, eq(oauthResource.identifier, oauthClientResource.resourceId))
      .where(
        and(eq(oauthConsent.userId, ownerId), arrayContains(oauthConsent.resources, [resource])),
      )
      .orderBy(desc(oauthConsent.updatedAt), oauthConsent.id);
    return rows.map(summarizeMcpGrant);
  },
};
