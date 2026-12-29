import type { AiCredentialProvider } from "./db.ai-credentials.schema.js";
import type { Db } from "./db.types.js";

import { and, eq, sql } from "drizzle-orm";

import { userAiCredential } from "./db.ai-credentials.schema.js";

const scope = (ownerId: string, provider: AiCredentialProvider) =>
  and(eq(userAiCredential.ownerId, ownerId), eq(userAiCredential.provider, provider));

// Match the AI preference and reservation lock namespace to serialize settings writes per account.
const ownerLock = (ownerId: string) =>
  sql`select pg_advisory_xact_lock(hashtext(${"ai:" + ownerId}))`;

export async function getUserAiCredentialStatus(
  db: Pick<Db, "select">,
  ownerId: string,
  provider: AiCredentialProvider,
) {
  const [row] = await db
    .select({ updatedAt: userAiCredential.updatedAt })
    .from(userAiCredential)
    .where(scope(ownerId, provider))
    .limit(1);
  return { configured: Boolean(row), updatedAt: row?.updatedAt ?? null };
}

export async function getUserAiCredentialSealed(
  db: Pick<Db, "select">,
  ownerId: string,
  provider: AiCredentialProvider,
) {
  const [row] = await db
    .select({ sealed: userAiCredential.sealed })
    .from(userAiCredential)
    .where(scope(ownerId, provider))
    .limit(1);
  return row?.sealed ?? null;
}

export async function setUserAiCredentialSealed(
  db: Db,
  ownerId: string,
  provider: AiCredentialProvider,
  sealed: string,
) {
  return db.transaction(async (tx) => {
    await tx.execute(ownerLock(ownerId));
    const updatedAt = new Date();
    await tx
      .insert(userAiCredential)
      .values({ ownerId, provider, sealed, updatedAt })
      .onConflictDoUpdate({
        target: [userAiCredential.ownerId, userAiCredential.provider],
        set: { sealed, updatedAt },
      });
    return { configured: true, updatedAt };
  });
}

export async function deleteUserAiCredentialSealed(
  db: Db,
  ownerId: string,
  provider: AiCredentialProvider,
) {
  return db.transaction(async (tx) => {
    await tx.execute(ownerLock(ownerId));
    await tx.delete(userAiCredential).where(scope(ownerId, provider));
    return { configured: false, updatedAt: null };
  });
}
