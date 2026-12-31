import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { authUser } from "./db.auth.schema.js";

export const privateFolder = pgTable(
  "private_folder",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    parentId: text("parent_id"),
    name: text("name").notNull(),
    systemKey: text("system_key", {
      enum: [
        "banking",
        "credit_borrowing",
        "retirement",
        "investments",
        "insurance",
        "payments",
        "uncategorized",
      ],
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    index("private_folder_owner_parent_idx").on(table.ownerId, table.parentId),
    uniqueIndex("private_folder_owner_system_key_uidx").on(table.ownerId, table.systemKey),
    check(
      "private_folder_system_root_check",
      sql`${table.systemKey} is null or (${table.parentId} is null and ${table.deletedAt} is null and ${table.systemKey} in ('banking','credit_borrowing','retirement','investments','insurance','payments','uncategorized'))`,
    ),
  ],
);

export const privateFile = pgTable(
  "private_file",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    folderId: text("folder_id").references(() => privateFolder.id),
    objectKey: text("object_key").notNull().unique(),
    fileName: text("file_name").notNull(),
    originalFileName: text("original_file_name"),
    renameState: text("rename_state", {
      enum: ["pending", "auto", "manual", "restored", "skipped"],
    }),
    mimeType: text("mime_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    sha256Hex: text("sha256_hex").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    index("private_file_owner_folder_idx").on(table.ownerId, table.folderId),
    // Advisory owner transactions enforce future reuse; keep historical duplicates intact.
    index("private_file_owner_content_idx")
      .on(table.ownerId, table.sha256Hex, table.sizeBytes)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const privateFileMetadata = pgTable("private_file_metadata", {
  fileId: text("file_id")
    .primaryKey()
    .references(() => privateFile.id),
  sha256Hex: text("sha256_hex").notNull(),
  kind: text("kind").notNull(),
  status: text("status").notNull(),
  attemptId: text("attempt_id").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});
