import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAppEnv } from "@timestate/packages/config";
import { databaseUrlSchema } from "@timestate/packages/db";
import { logLevelSchema } from "@timestate/packages/logger";
import { z } from "zod";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: logLevelSchema.default("info"),
  WORKER_MESSAGE: z.string().min(1).default("hello world"),
  PORT: z.coerce.number().int().positive().default(4002),
  DATABASE_URL: databaseUrlSchema.default(
    "postgresql://timestate:localdev@localhost:4003/timestate",
  ),
});

export type Env = z.infer<typeof envSchema>;

export function loadWorkerEnv(input?: Record<string, string | undefined>): Env {
  const base = loadAppEnv(envSchema, { rootDir: appRoot });
  return input ? envSchema.parse({ ...base, ...input }) : base;
}
