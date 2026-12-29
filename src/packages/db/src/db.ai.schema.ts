import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { authUser } from "./db.auth.schema.js";

/** Missing preference row deliberately means enabled for existing and new accounts. */
export const aiProviderKeys = ["ollama", "google", "gateway"] as const;
export type AiProviderKey = (typeof aiProviderKeys)[number];
export const aiModelPurposes = [
  "documentProcessing",
  "summarization",
  "embedding",
  "chat",
  "vision",
] as const;
export type AiModelPurpose = (typeof aiModelPurposes)[number];
export type AiModelSelections = Partial<
  Record<AiProviderKey, Partial<Record<AiModelPurpose, string>>>
>;
export const userAiPreference = pgTable(
  "user_ai_preference",
  {
    ownerId: text("owner_id")
      .primaryKey()
      .references(() => authUser.id, { onDelete: "cascade" }),
    enabled: boolean("enabled").notNull().default(true),
    provider: text("provider", { enum: aiProviderKeys }).notNull().default("ollama"),
    modelSelections: jsonb("model_selections").$type<AiModelSelections>().notNull().default({}),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("user_ai_preference_provider_check", sql`${t.provider} in ('ollama','google','gateway')`),
  ],
);

/** Append-only per-call lifecycle; a started call without finished is unknown/pending, never zero tokens. */
export const aiUsageEvent = pgTable(
  "ai_usage_event",
  {
    callId: text("call_id").notNull(),
    event: text("event").notNull(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    operation: text("operation").notNull(),
    module: text("module").notNull().default("legacy"),
    workflowId: text("workflow_id"),
    itemId: text("item_id"),
    outcome: text("outcome"),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    elapsedMs: integer("elapsed_ms"),
    reservedTokens: integer("reserved_tokens"),
    chargedTokens: integer("charged_tokens"),
    retryNotBefore: timestamp("retry_not_before", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.callId, t.event] }),
    index("ai_usage_owner_created_idx").on(t.ownerId, t.createdAt),
    index("ai_usage_model_created_idx").on(t.provider, t.model, t.createdAt),
  ],
);
