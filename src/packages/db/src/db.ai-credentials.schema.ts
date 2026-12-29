import { sql } from "drizzle-orm";
import { check, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

import { authUser } from "./db.auth.schema.js";

export const aiCredentialProviders = ["google", "gateway"] as const;
export type AiCredentialProvider = (typeof aiCredentialProviders)[number];

/** Only encrypted, owner/provider-bound credentials are persisted. */
export const userAiCredential = pgTable(
  "user_ai_credential",
  {
    ownerId: text("owner_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    provider: text("provider", { enum: aiCredentialProviders }).notNull(),
    sealed: text("sealed").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.ownerId, t.provider] }),
    check("user_ai_credential_provider_check", sql`${t.provider} in ('google','gateway')`),
  ],
);
