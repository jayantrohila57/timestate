import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Planning-example bank record (see docs/bank.md). */
export const bank = pgTable("bank", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  ownerId: text("owner_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});
