import type { UsersFilter } from "../schema/user.schema.js";

import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";

import {
  type AdminExecutor,
  authUserHasRole as hasRole,
  toManagedUser as output,
} from "@timestate/feature-auth/management";
import { authSession, authUser } from "@timestate/packages-db";

const safeLike = (name: string) => `%${name.replace(/[\\%_]/gu, (match) => `\\${match}`)}%`;
export const userRepository = {
  async list(db: AdminExecutor, filter: UsersFilter) {
    const pattern = filter.search ? safeLike(filter.search) : null;
    const where = and(
      pattern ? or(ilike(authUser.name, pattern), ilike(authUser.email, pattern)) : undefined,
      filter.role ? hasRole(filter.role) : undefined,
      filter.status ? eq(authUser.banned, filter.status === "suspended") : undefined,
    );
    const [rows, totals] = await Promise.all([
      db
        .select({
          user: authUser,
          active: sql<string>`(select count(*)::text from ${authSession} where ${authSession.userId}=${authUser.id} and ${authSession.expiresAt}>now())`,
        })
        .from(authUser)
        .where(where)
        .orderBy(desc(authUser.createdAt), authUser.id)
        .limit(filter.limit)
        .offset(filter.offset),
      db.select({ total: count() }).from(authUser).where(where),
    ]);
    return {
      items: rows.map((row) => output(row.user, Number(row.active))),
      total: totals[0]?.total ?? 0,
      limit: filter.limit,
      offset: filter.offset,
    };
  },
  async updateSuspension(db: AdminExecutor, id: string, banned: boolean, reason: string | null) {
    await db
      .update(authUser)
      .set({ banned, banReason: reason, banExpires: null, updatedAt: new Date() })
      .where(eq(authUser.id, id));
  },
};
