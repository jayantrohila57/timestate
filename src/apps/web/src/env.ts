import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAppEnv } from "@timestate/config";
import { z } from "zod";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  PORT: z.coerce.number().int().positive().default(4001),
});

export type Env = z.infer<typeof envSchema>;

export function loadWebEnv(input?: Record<string, string | undefined>): Env {
  const base = loadAppEnv(envSchema, { rootDir: appRoot });
  return input ? envSchema.parse({ ...base, ...input }) : base;
}
