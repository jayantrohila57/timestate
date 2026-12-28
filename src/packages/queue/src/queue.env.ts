import { z } from "zod";

import { databaseUrlSchema } from "@timestate/packages-db";

/** Same rules as `DATABASE_URL` — pg-boss shares Postgres with Drizzle. */
export const queueConnectionSchema = databaseUrlSchema;

export const createPgBossConfigSchema = z.object({
  connectionString: queueConnectionSchema,
  boss: z.record(z.string(), z.unknown()).optional(),
});
