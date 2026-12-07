import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Persisted result of `timestate.probe` jobs (see feature/queue-jobs). */
export const queueProbeResult = pgTable("queue_probe_result", {
  runId: text("run_id").primaryKey(),
  jobId: text("job_id").notNull(),
  messageDigest: text("message_digest").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }).notNull(),
  result: jsonb("result").$type<Record<string, unknown>>().notNull(),
});
