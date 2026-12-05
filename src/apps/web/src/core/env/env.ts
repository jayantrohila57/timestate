import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { betterAuthSecretSchema, betterAuthUrlSchema } from "@timestate/feature/auth";
import { loadAppEnv } from "@timestate/packages/config";
import { databaseUrlSchema } from "@timestate/packages/db";
import { logLevelSchema } from "@timestate/packages/logger";
import { ollamaBaseUrlSchema } from "@timestate/packages/ollama";
import { s3BucketSchema, s3ClientConfigSchema } from "@timestate/packages/storage";
import { z } from "zod";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: logLevelSchema.default("info"),
  PORT: z.coerce.number().int().positive().default(4001),
  DATABASE_URL: databaseUrlSchema.default(
    "postgresql://timestate:localdev@localhost:4003/timestate",
  ),
  S3_ENDPOINT: s3ClientConfigSchema.shape.endpoint.default("http://localhost:4004"),
  S3_ACCESS_KEY_ID: s3ClientConfigSchema.shape.accessKeyId.default("timestate"),
  S3_SECRET_ACCESS_KEY: s3ClientConfigSchema.shape.secretAccessKey.default("localdev"),
  S3_REGION: s3ClientConfigSchema.shape.region.default("us-east-1"),
  S3_BUCKET: s3BucketSchema.default("timestate"),
  OLLAMA_BASE_URL: ollamaBaseUrlSchema.default("http://localhost:4006"),
  BETTER_AUTH_SECRET: betterAuthSecretSchema.default("timestate-local-dev-auth-secret-0001"),
  BETTER_AUTH_URL: betterAuthUrlSchema.default("http://localhost:4001"),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(input?: Record<string, string | undefined>): Env {
  const base = loadAppEnv(envSchema, { rootDir: appRoot });
  return input ? envSchema.parse({ ...base, ...input }) : base;
}
