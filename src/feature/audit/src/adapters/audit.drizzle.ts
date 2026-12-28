import type { AuditStore } from "../types/audit.types.js";

import { desc } from "drizzle-orm";

import { auditLog, type Db } from "@timestate/packages-db";

type AuditExecutor = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];
export function createDrizzleAuditStore(db: AuditExecutor): AuditStore {
  return {
    async append(record) {
      await db.insert(auditLog).values({
        id: record.id,
        actionId: record.actionId,
        occurredAt: record.occurredAt,
        actorId: record.actorId ?? null,
        executionId: record.executionId ?? null,
        targetType: record.targetType ?? null,
        targetId: record.targetId ?? null,
        metadata: record.metadata ?? null,
      });
    },
    async list(options) {
      const limit = options?.limit ?? 100;
      const rows = await db.select().from(auditLog).orderBy(desc(auditLog.occurredAt)).limit(limit);
      return rows.map((row) => ({
        id: row.id,
        actionId: row.actionId,
        occurredAt: row.occurredAt,
        actorId: row.actorId ?? undefined,
        executionId: row.executionId ?? undefined,
        targetType: row.targetType ?? undefined,
        targetId: row.targetId ?? undefined,
        metadata: row.metadata ?? undefined,
      }));
    },
  };
}
