import type { AdminExecutor } from "@timestate/feature-auth/management";

import { and, count, desc, eq, gt } from "drizzle-orm";

import { authSession } from "@timestate/packages-db";

import { adminSessionRecord, type SessionsFilter } from "../schema/session.schema.js";

export const sessionRepository = {
  async listSessions(db: AdminExecutor, userId: string, filter: SessionsFilter) {
    const where = and(
      eq(authSession.userId, userId),
      filter.activeOnly === "true" ? gt(authSession.expiresAt, new Date()) : undefined,
    );
    const [rows, total] = await Promise.all([
      db
        .select({
          id: authSession.id,
          userId: authSession.userId,
          createdAt: authSession.createdAt,
          updatedAt: authSession.updatedAt,
          expiresAt: authSession.expiresAt,
        })
        .from(authSession)
        .where(where)
        .orderBy(desc(authSession.createdAt), authSession.id)
        .limit(filter.limit)
        .offset(filter.offset),
      db.select({ total: count() }).from(authSession).where(where),
    ]);
    return {
      items: rows.map((s) =>
        adminSessionRecord.parse({
          id: s.id,
          userId: s.userId,
          createdAt: s.createdAt.toISOString(),
          updatedAt: s.updatedAt.toISOString(),
          expiresAt: s.expiresAt.toISOString(),
          active: s.expiresAt.getTime() > Date.now(),
        }),
      ),
      total: total[0]?.total ?? 0,
      limit: filter.limit,
      offset: filter.offset,
    };
  },
};
