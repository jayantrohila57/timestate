import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  vector,
} from "drizzle-orm/pg-core";

import { authUser } from "./db.auth.schema.js";
import { privateFile } from "./db.private-files.schema.js";

export const ragDocument = pgTable(
  "rag_document",
  {
    fileId: text("file_id")
      .primaryKey()
      .references(() => privateFile.id, { onDelete: "cascade" }),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id),
    sourceHash: text("source_hash").notNull(),
    version: text("version").notNull(),
    model: text("model").notNull(),
    chunkCount: integer("chunk_count").notNull(),
    indexedAt: timestamp("indexed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("rag_document_owner_idx").on(table.ownerId),
    check("rag_document_positive_chunks", sql`${table.chunkCount} > 0`),
  ],
);

export const ragChunk = pgTable(
  "rag_chunk",
  {
    fileId: text("file_id")
      .notNull()
      .references(() => ragDocument.fileId, { onDelete: "cascade" }),
    ordinal: integer("ordinal").notNull(),
    sourcePage: integer("source_page"),
    rowStart: integer("row_start").notNull(),
    rowEnd: integer("row_end").notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 768 }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.fileId, table.ordinal] }),
    check("rag_chunk_rows", sql`${table.rowStart} > 0 and ${table.rowEnd} >= ${table.rowStart}`),
  ],
);
