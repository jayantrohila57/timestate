import type { UsersFilter } from "../schema/user.schema.js";

import { and, count, desc, eq, gt, ilike, inArray, or } from "drizzle-orm";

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
        .select()
        .from(authUser)
        .where(where)
        .orderBy(desc(authUser.createdAt), authUser.id)
        .limit(filter.limit)
        .offset(filter.offset),
      db.select({ total: count() }).from(authUser).where(where),
    ]);
    // Count sessions only for the users on the page. The previous correlated raw SQL
    // relied on column qualification that Drizzle removes in a single-table select,
    // causing the unqualified outer user ID to resolve to the inner session ID.
    const activeSessions = rows.length
      ? await db
          .select({ userId: authSession.userId, active: count() })
          .from(authSession)
          .where(
            and(
              inArray(
                authSession.userId,
                rows.map((row) => row.id),
              ),
              gt(authSession.expiresAt, new Date()),
            ),
          )
          .groupBy(authSession.userId)
      : [];
    const activeByUser = new Map(activeSessions.map((row) => [row.userId, row.active]));
    return {
      items: rows.map((row) => output(row, activeByUser.get(row.id) ?? 0)),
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
