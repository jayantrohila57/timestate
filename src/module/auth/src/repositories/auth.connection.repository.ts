import type { Db } from "@timestate/packages-db";

import { eq, sql } from "drizzle-orm";

import { authAccount, authUser } from "@timestate/packages-db";

export type ConnectionState = {
  emailVerified: boolean;
  accounts: readonly { id: string; provider: string }[];
};
export type ConnectionRepository = {
  read: (db: Db, ownerId: string) => Promise<ConnectionState | null>;
  locked: <T>(
    db: Db,
    ownerId: string,
    perform: (state: ConnectionState | null) => Promise<T>,
  ) => Promise<T | null>;
};
export const authConnectionRepository: ConnectionRepository = {
  async read(db, ownerId) {
    const [user] = await db
      .select({ emailVerified: authUser.emailVerified })
      .from(authUser)
      .where(eq(authUser.id, ownerId))
      .limit(1);
    if (!user) return null;
    const accounts = await db
      .select({ id: authAccount.id, provider: authAccount.providerId })
      .from(authAccount)
      .where(eq(authAccount.userId, ownerId));
    return { emailVerified: user.emailVerified, accounts };
  },
  async locked(db, ownerId, perform) {
    return db.transaction(async (tx) => {
      // Non-blocking cross-process per-owner mutex. SDK mutations run inside this guard;
      // no account row locks are held while the SDK uses its own connection.
      const result = await tx.execute<{ locked: boolean }>(
        sql`select pg_try_advisory_xact_lock(hashtextextended(${`timestate:account-unlink:${ownerId}`}, 0)) as locked`,
      );
      if (result.rows[0]?.locked !== true) return null;
      const [user] = await tx
        .select({ emailVerified: authUser.emailVerified })
        .from(authUser)
        .where(eq(authUser.id, ownerId))
        .limit(1);
      if (!user) return perform(null);
      const accounts = await tx
        .select({ id: authAccount.id, provider: authAccount.providerId })
        .from(authAccount)
        .where(eq(authAccount.userId, ownerId));
      return perform({ emailVerified: user.emailVerified, accounts });
    });
  },
};
