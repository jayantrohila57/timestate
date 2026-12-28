import { index, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

import { authUser } from "./db.auth.schema.js";
import { privateFile } from "./db.private-files.schema.js";

export const fileCategory = pgTable(
  "file_category",
  {
    fileId: text("file_id")
      .primaryKey()
      .references(() => privateFile.id),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    category: text("category").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("file_category_owner_category_idx").on(table.ownerId, table.category)],
);

export const fileTag = pgTable(
  "file_tag",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("file_tag_owner_normalized_unique").on(table.ownerId, table.normalizedName),
  ],
);

export const fileTagAssignment = pgTable(
  "file_tag_assignment",
  {
    fileId: text("file_id")
      .notNull()
      .references(() => privateFile.id),
    tagId: text("tag_id")
      .notNull()
      .references(() => fileTag.id, { onDelete: "cascade" }),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.fileId, table.tagId] }),
    index("file_tag_assignment_owner_file_idx").on(table.ownerId, table.fileId),
  ],
);
