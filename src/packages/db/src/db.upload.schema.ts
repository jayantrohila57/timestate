import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { authUser } from "./db.auth.schema.js";
import { privateFile, privateFolder } from "./db.private-files.schema.js";

export const fileUpload = pgTable(
  "file_upload",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    folderId: text("folder_id").references(() => privateFolder.id),
    idempotencyKey: text("idempotency_key").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    totalBytes: bigint("total_bytes", { mode: "number" }).notNull(),
    receivedBytes: bigint("received_bytes", { mode: "number" }).notNull().default(0),
    sha256Hex: text("sha256_hex"),
    status: text("status").notNull(),
    fileId: text("file_id").references(() => privateFile.id),
    deduplicated: boolean("deduplicated").notNull().default(false),
    errorCode: text("error_code"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("file_upload_owner_key_unique").on(t.ownerId, t.idempotencyKey),
    index("file_upload_owner_status_idx").on(t.ownerId, t.status),
  ],
);

export const fileUploadChunk = pgTable(
  "file_upload_chunk",
  {
    uploadId: text("upload_id")
      .notNull()
      .references(() => fileUpload.id),
    index: integer("chunk_index").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    sha256Hex: text("sha256_hex").notNull(),
    objectKey: text("object_key").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.uploadId, t.index] })],
);

export const userNotification = pgTable(
  "user_notification",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    eventKey: text("event_key").notNull(),
    kind: text("kind").notNull(),
    message: text("message").notNull(),
    targetId: text("target_id"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    inboxVisible: boolean("inbox_visible").notNull().default(true),
    readAt: timestamp("read_at", { withTimezone: true, mode: "date" }),
  },
  (t) => [
    uniqueIndex("user_notification_owner_event_unique").on(t.ownerId, t.eventKey),
    index("user_notification_owner_read_idx").on(t.ownerId, t.readAt),
    index("user_notification_owner_inbox_idx").on(t.ownerId, t.inboxVisible, t.readAt),
  ],
);

export const userNotificationPreference = pgTable("user_notification_preference", {
  ownerId: text("owner_id")
    .primaryKey()
    .references(() => authUser.id, { onDelete: "cascade" }),
  uploadResults: boolean("upload_results").notNull().default(true),
  importResults: boolean("import_results").notNull().default(true),
  actionRequired: boolean("action_required").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});
