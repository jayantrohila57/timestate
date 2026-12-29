import { and, count, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";

import { auditLog, type Db } from "@timestate/packages-db";

import { type ActivityFilter, activityRecord } from "../schema/audit.read.schema.js";
import { safeAdminSnapshot } from "../schema/audit.safe-admin.schema.js";

type Row = typeof auditLog.$inferSelect;
function output(row: Row) {
  const value = row.metadata?.["outcome"];
  const before = safeAdminSnapshot.safeParse(row.metadata?.["before"]);
  const after = safeAdminSnapshot.safeParse(row.metadata?.["after"]);
  const revoked = row.metadata?.["revoked"];
  return activityRecord.parse({
    ...(before.success ? { before: before.data } : {}),
    ...(after.success ? { after: after.data } : {}),
    ...(typeof revoked === "number" && Number.isSafeInteger(revoked) && revoked >= 0
      ? { revoked }
      : {}),

    id: row.id,
    actionId: row.actionId,
    actorId: row.actorId,
    targetType: row.targetType,
    targetId: row.targetId,
    executionId: row.executionId,
    occurredAt: row.occurredAt.toISOString(),
    outcome:
      typeof value === "string" && ["success", "failed", "error"].includes(value) ? value : null,
    code: typeof row.metadata?.["code"] === "string" ? row.metadata["code"] : null,
  });
}
export const activityRepository = {
  async list(db: Db, filter: ActivityFilter, actorId?: string, actionIds?: readonly string[]) {
    const effectiveActor = actorId ?? filter.actorId;
    const where = and(
      effectiveActor ? eq(auditLog.actorId, effectiveActor) : undefined,
      filter.actionId ? eq(auditLog.actionId, filter.actionId) : undefined,
      actionIds ? inArray(auditLog.actionId, [...actionIds]) : undefined,
      filter.outcome ? sql`${auditLog.metadata}->>'outcome' = ${filter.outcome}` : undefined,
      filter.from ? gte(auditLog.occurredAt, new Date(filter.from)) : undefined,
      filter.to ? lte(auditLog.occurredAt, new Date(filter.to)) : undefined,
    );
    const [rows, total] = await Promise.all([
      db
        .select()
        .from(auditLog)
        .where(where)
        .orderBy(desc(auditLog.occurredAt), auditLog.id)
        .limit(filter.limit)
        .offset(filter.offset),
      db.select({ total: count() }).from(auditLog).where(where),
    ]);
    return {
      items: rows.map(output),
      total: total[0]?.total ?? 0,
      limit: filter.limit,
      offset: filter.offset,
    };
  },
  async get(db: Db, id: string, actorId?: string) {
    const row = (
      await db
        .select()
        .from(auditLog)
        .where(and(eq(auditLog.id, id), actorId ? eq(auditLog.actorId, actorId) : undefined))
        .limit(1)
    )[0];
    return row ? output(row) : undefined;
  },
};
