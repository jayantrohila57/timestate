import { and, count, eq, gt, ne, sql } from "drizzle-orm";

import {
  type SafeAdminSnapshot as AdminSnapshot,
  createAuditRecorder,
  createDrizzleAuditStore,
  safeAdminSnapshot as safeSnapshot,
} from "@timestate/feature-audit";
import { authSession, authUser, type Database, type Db } from "@timestate/packages-db";

import { parseBetterAuthRoles } from "../core/auth.roles.js";
import { adminUserRecord } from "./management.schemas.js";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type AdminExecutor = Db | Tx;
type UserRow = typeof authUser.$inferSelect;
export const hasRole = (role: string) =>
  sql`${role}=any(string_to_array(regexp_replace(coalesce(nullif(${authUser.role},''),'user'),'\\s','','g'),','))`;
const activeSessions = (userId: string) =>
  and(eq(authSession.userId, userId), gt(authSession.expiresAt, new Date()));
export function output(row: UserRow, active: number) {
  return adminUserRecord.parse({
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.emailVerified,
    roles: parseBetterAuthRoles(row.role),
    suspended: row.banned,
    suspensionReason: row.banReason,
    suspensionExpiresAt: row.banExpires?.toISOString() ?? null,
    activeSessions: active,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}
export function snapshot(record: ReturnType<typeof output>): AdminSnapshot {
  return safeSnapshot.parse({
    roles: record.roles,
    suspended: record.suspended,
    suspensionExpiresAt: record.suspensionExpiresAt,
    suspensionReasonPresent: record.suspensionReason !== null,
    activeSessions: record.activeSessions,
  });
}
export const managementRepository = {
  transaction<T>(database: Database, run: (tx: Tx) => Promise<T>) {
    return database.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(987351112,881043087)`);
      return run(tx);
    });
  },
  async actor(db: AdminExecutor, id: string) {
    const row = (
      await db
        .select({ id: authUser.id })
        .from(authUser)
        .where(and(eq(authUser.id, id), eq(authUser.banned, false), hasRole("admin")))
        .limit(1)
    )[0];
    return row !== undefined;
  },
  async find(db: AdminExecutor, id: string) {
    const row = (await db.select().from(authUser).where(eq(authUser.id, id)).limit(1))[0];
    if (!row) return undefined;
    const active =
      (await db.select({ count: count() }).from(authSession).where(activeSessions(id)))[0]?.count ??
      0;
    return output(row, active);
  },
  async activeAdminsBesides(db: AdminExecutor, id: string) {
    return (
      (
        await db
          .select({ total: count() })
          .from(authUser)
          .where(and(ne(authUser.id, id), eq(authUser.banned, false), hasRole("admin")))
      )[0]?.total ?? 0
    );
  },
  async revokeSessions(db: AdminExecutor, userId: string, sessionId?: string) {
    return (
      await db
        .delete(authSession)
        .where(
          and(
            eq(authSession.userId, userId),
            sessionId ? eq(authSession.id, sessionId) : undefined,
          ),
        )
        .returning({ id: authSession.id })
    ).length;
  },
  async audit(
    db: AdminExecutor,
    input: {
      actionId: string;
      actorId: string;
      executionId: string;
      targetId: string;
      outcome: "success" | "failed" | "error";
      code?: string;
      before?: AdminSnapshot;
      after?: AdminSnapshot;
      revoked?: number;
    },
  ) {
    const { actionId, actorId, executionId, targetId, ...metadata } = input;
    await createAuditRecorder({ store: createDrizzleAuditStore(db) }).record({
      actionId,
      actorId,
      executionId,
      targetType: "user",
      targetId,
      metadata,
    });
  },
};
