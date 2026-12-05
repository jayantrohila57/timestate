import { databaseUrlSchema } from "@timestate/packages-db";
import { z } from "zod";

/** Same rules as `DATABASE_URL` — pg-boss shares Postgres with Drizzle. */
export const queueConnectionSchema = databaseUrlSchema;

export type QueueConnection = z.infer<typeof queueConnectionSchema>;

export const createPgBossConfigSchema = z.object({
  connectionString: queueConnectionSchema,
  boss: z.record(z.string(), z.unknown()).optional(),
});

export type CreatePgBossConfig = z.infer<typeof createPgBossConfigSchema>;
