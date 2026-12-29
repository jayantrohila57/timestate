import type { Db } from "@timestate/packages-db";
import type { AccountDetailsExportRecord } from "../schema/auth.privacy.schema.js";

import { and, desc, eq, gt } from "drizzle-orm";

import { authSession, authUser } from "@timestate/packages-db";

import { accountDetailsExportRecord } from "../schema/auth.privacy.schema.js";
import { authSecurityRepository } from "./auth.security.repository.js";

/** Owner-scoped, projected account information. Never query secrets or document bytes. */
export async function getAccountDetailsExport(
  db: Db,
  ownerId: string,
  mcpResource: string,
  now = new Date(),
): Promise<AccountDetailsExportRecord | null> {
  const [profile] = await db
    .select({
      id: authUser.id,
      name: authUser.name,
      email: authUser.email,
      emailVerified: authUser.emailVerified,
      createdAt: authUser.createdAt,
      updatedAt: authUser.updatedAt,
    })
    .from(authUser)
    .where(eq(authUser.id, ownerId))
    .limit(1);
  if (!profile) return null;

  const [accounts, sessions, consents] = await Promise.all([
    authSecurityRepository.connectedAccounts(db, ownerId),
    db
      .select({
        userAgent: authSession.userAgent,
        ipAddress: authSession.ipAddress,
        createdAt: authSession.createdAt,
        updatedAt: authSession.updatedAt,
        expiresAt: authSession.expiresAt,
      })
      .from(authSession)
      .where(and(eq(authSession.userId, ownerId), gt(authSession.expiresAt, now)))
      .orderBy(desc(authSession.updatedAt)),
    authSecurityRepository.deviceAuthorizations(db, ownerId, mcpResource),
  ]);

  // A second, explicit output allowlist avoids accidentally exporting later added DB fields.
  return accountDetailsExportRecord.parse({
    formatVersion: 1,
    dataScope: "account_details",
    generatedAt: now.toISOString(),
    profile: {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      emailVerified: profile.emailVerified,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    },
    connectedAccounts: accounts.map((account) => ({
      provider: account.provider,
      connectedAt: account.connectedAt,
      updatedAt: account.updatedAt,
    })),
    activeSessions: sessions.map((session) => ({
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      createdAt: session.createdAt.toISOString(),
      updatedAt: session.updatedAt.toISOString(),
      expiresAt: session.expiresAt.toISOString(),
    })),
    mcpConsentScope: "configured_resource",
    mcpConsents: consents.map((consent) => ({
      name: consent.name,
      status: consent.status,
      scopes: consent.scopes,
      createdAt: consent.createdAt,
      updatedAt: consent.updatedAt,
      lastUsedAt: consent.lastUsedAt,
      expiresAt: consent.expiresAt,
    })),
  });
}
