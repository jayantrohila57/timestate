import type { ConstructorOptions, PgBoss } from "pg-boss";
import type { z } from "zod";
import type { createPgBossConfigSchema, queueConnectionSchema } from "./queue.env.js";

export type { PgBoss };

export type PgBossStartOptions = Parameters<PgBoss["start"]>[0];

export type CreatePgBossOptions = {
  connectionString: string;
  boss?: Omit<ConstructorOptions, "connectionString">;
};

export type QueueConnection = z.infer<typeof queueConnectionSchema>;

export type CreatePgBossConfig = z.infer<typeof createPgBossConfigSchema>;
