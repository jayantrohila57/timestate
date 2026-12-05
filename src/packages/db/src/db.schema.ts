export * from "./db.auth.schema.js";

import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Key/value store for app-wide metadata (placeholder until domain tables land). */
export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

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
