import type { Db } from "@timestate/packages-db";

import { and, arrayContains, eq, inArray, sql } from "drizzle-orm";

import { oauthAccessToken, oauthConsent, oauthRefreshToken } from "@timestate/packages-db";
import { failed, success } from "@timestate/packages-errors";

const singleResource = (resources: string[] | null, resource: string) =>
  resources?.length === 1 && resources[0] === resource;
const ambiguous = (record: { resources: string[] | null; scopes: string[] }, resource: string) =>
  (record.resources?.includes(resource) && !singleResource(record.resources, resource)) ||
  (!record.resources?.length && record.scopes.some((scope) => scope.startsWith("mcp:")));

class MixedResourceAuthorization extends Error {}

/** Revoke the actual owner/client/current MCP grant, not the globally registered client or browser session. */
export async function revokeMcpAuthorization(
  db: Db,
  ownerId: string,
  consentId: string,
  resource: string,
) {
  try {
    return await db.transaction(async (tx) => {
      // Serialize repeated clicks for the same owner; keep every predicate owner scoped.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${ownerId}))`);
      const [selected] = await tx
        .select({ clientId: oauthConsent.clientId })
        .from(oauthConsent)
        .where(
          and(
            eq(oauthConsent.id, consentId),
            eq(oauthConsent.userId, ownerId),
            arrayContains(oauthConsent.resources, [resource]),
          ),
        )
        .for("update");
      if (!selected) return failed("MCP authorization not found", { code: "NOT_FOUND" });
      const clientId = selected.clientId;
      const consentWhere = and(
        eq(oauthConsent.userId, ownerId),
        eq(oauthConsent.clientId, clientId),
        arrayContains(oauthConsent.resources, [resource]),
      );
      const consents = await tx
        .select({ resources: oauthConsent.resources })
        .from(oauthConsent)
        .where(consentWhere)
        .for("update");
      // Native MCP applications are single-resource. Refuse ambiguous/multi-resource authorizations instead of destroying unrelated consent.
      if (consents.some((row) => !singleResource(row.resources, resource)))
        throw new MixedResourceAuthorization();
      const refreshWhere = and(
        eq(oauthRefreshToken.userId, ownerId),
        eq(oauthRefreshToken.clientId, clientId),
      );
      const accessWhere = and(
        eq(oauthAccessToken.userId, ownerId),
        eq(oauthAccessToken.clientId, clientId),
      );
      const refresh = await tx
        .select({
          id: oauthRefreshToken.id,
          resources: oauthRefreshToken.resources,
          scopes: oauthRefreshToken.scopes,
        })
        .from(oauthRefreshToken)
        .where(refreshWhere)
        .for("update");
      const access = await tx
        .select({ resources: oauthAccessToken.resources, scopes: oauthAccessToken.scopes })
        .from(oauthAccessToken)
        .where(accessWhere)
        .for("update");
      if ([...refresh, ...access].some((row) => ambiguous(row, resource)))
        throw new MixedResourceAuthorization();
      const refreshIds = refresh
        .filter((row) => singleResource(row.resources, resource))
        .map((row) => row.id);
      // Delete opaque access tokens for this owner/client/resource before deleting refresh tokens.
      await tx
        .delete(oauthAccessToken)
        .where(and(accessWhere, eq(oauthAccessToken.resources, [resource])));
      if (refreshIds.length) {
        // Refuse if a refresh token has any other remaining child, avoiding accidental cascade deletion.
        const [otherChild] = await tx
          .select({ id: oauthAccessToken.id })
          .from(oauthAccessToken)
          .where(inArray(oauthAccessToken.refreshId, refreshIds))
          .limit(1);
        if (otherChild) throw new MixedResourceAuthorization();
        await tx
          .delete(oauthRefreshToken)
          .where(
            and(
              refreshWhere,
              inArray(oauthRefreshToken.id, refreshIds),
              eq(oauthRefreshToken.resources, [resource]),
            ),
          );
      }
      // MCP bearer authorization checks the live consent on every request, including already-issued JWTs.
      await tx
        .delete(oauthConsent)
        .where(and(consentWhere, eq(oauthConsent.resources, [resource])));
      const [remaining] = await tx
        .select({ id: oauthConsent.id })
        .from(oauthConsent)
        .where(consentWhere)
        .limit(1);
      if (remaining) throw new MixedResourceAuthorization();
      return success(null, "MCP application authorization revoked");
    });
  } catch (error) {
    if (error instanceof MixedResourceAuthorization)
      return failed(
        "This authorization includes other or unidentified resources and cannot be safely revoked here",
        { code: "VALIDATION_FAILED" },
      );
    throw error;
  }
}
