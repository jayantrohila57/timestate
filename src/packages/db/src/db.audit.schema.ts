import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Append-only log of auditable actions (see feature/audit). */
export const auditLog = pgTable("audit_log", {
  id: text("id").primaryKey(),
  actionId: text("action_id").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" }).notNull(),
  actorId: text("actor_id"),
  executionId: text("execution_id"),
  targetType: text("target_type"),
  targetId: text("target_id"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
});
