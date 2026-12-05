import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Key/value store for app-wide metadata (placeholder until domain tables land). */
export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});
