import { index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

import { authUser } from "./db.auth.schema.js";
import { privateFile } from "./db.private-files.schema.js";
import { fileUpload } from "./db.upload.schema.js";

export const importWorkflowBatch = pgTable(
  "import_workflow_batch",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    idempotencyKey: text("idempotency_key").notNull(),
    processingStartedAt: timestamp("processing_started_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("import_workflow_owner_key_unique").on(t.ownerId, t.idempotencyKey),
    index("import_workflow_owner_created_idx").on(t.ownerId, t.createdAt),
  ],
);

export const importWorkflowItem = pgTable(
  "import_workflow_item",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    batchId: text("batch_id")
      .notNull()
      .references(() => importWorkflowBatch.id),
    uploadId: text("upload_id")
      .notNull()
      .references(() => fileUpload.id),
    clientFileId: text("client_file_id"),
    fileId: text("file_id").references(() => privateFile.id),
    status: text("status").notNull().default("waiting_upload"),
    stage: text("stage").notNull().default("upload"),
    attempts: integer("attempts").notNull().default(0),
    consecutiveAttempts: integer("consecutive_attempts").notNull().default(0),
    runToken: text("run_token"),
    leaseUntil: timestamp("lease_until", { withTimezone: true, mode: "date" }),
    reasonCode: text("reason_code"),
    chunkCount: integer("chunk_count"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("import_workflow_upload_unique").on(t.uploadId),
    uniqueIndex("import_workflow_batch_client_file_unique").on(t.batchId, t.clientFileId),
    index("import_workflow_batch_owner_idx").on(t.ownerId, t.batchId),
    index("import_workflow_item_ready_idx").on(t.status, t.leaseUntil),
  ],
);

/** Durable stage/substep history; no document content, credentials or passwords. */
export const importWorkflowJournal = pgTable(
  "import_workflow_journal",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    batchId: text("batch_id")
      .notNull()
      .references(() => importWorkflowBatch.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => importWorkflowItem.id, { onDelete: "cascade" }),
    attempt: integer("attempt").notNull(),
    attemptId: text("attempt_id"),
    stage: text("stage").notNull(),
    substep: text("substep"),
    status: text("status").notNull(),
    reasonCode: text("reason_code"),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }),
    endedAt: timestamp("ended_at", { withTimezone: true, mode: "date" }),
    timestamp: timestamp("timestamp", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("import_workflow_journal_owner_item_idx").on(t.ownerId, t.itemId, t.timestamp)],
);
