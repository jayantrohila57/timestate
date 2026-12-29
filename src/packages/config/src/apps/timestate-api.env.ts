import { z } from "zod";

import { databaseUrlSchema } from "@timestate/packages-db";
import { logLevelSchema } from "@timestate/packages-logger";
import { ollamaBaseUrlSchema } from "@timestate/packages-ollama";
import { s3BucketSchema, s3ClientConfigSchema } from "@timestate/packages-storage";

import { browserOriginSchema } from "../auth-redirect.js";
import { defineAppEnv } from "../env.manager.js";

/** Shared with `@timestate/feature/auth` (Better Auth env). */
export const betterAuthSecretSchema = z
  .string()
  .min(32, "BETTER_AUTH_SECRET must be at least 32 characters");

/** Shared with `@timestate/feature/auth` (Better Auth env). */
export const betterAuthUrlSchema = z.url();

const developmentAuthSecret = "timestate-local-dev-auth-secret-0001";

/** `@timestate/timestate-api` — one schema, one loader (`timestateApiEnv.load`). */
export const timestateApiEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    LOG_LEVEL: logLevelSchema.default("info"),
    PORT: z.coerce.number().int().positive().default(4001),
    HOSTNAME: z.string().default("0.0.0.0"),
    DATABASE_URL: databaseUrlSchema.default(
      "postgresql://timestate:localdev@localhost:4003/timestate",
    ),
    S3_ENDPOINT: s3ClientConfigSchema.shape.endpoint.default("http://localhost:4004"),
    S3_ACCESS_KEY_ID: s3ClientConfigSchema.shape.accessKeyId.default("timestate"),
    S3_SECRET_ACCESS_KEY: s3ClientConfigSchema.shape.secretAccessKey.default("localdev"),
    S3_REGION: s3ClientConfigSchema.shape.region.default("us-east-1"),
    S3_BUCKET: s3BucketSchema.default("timestate"),
    OLLAMA_BASE_URL: ollamaBaseUrlSchema.default("http://localhost:4006"),
    AI_CREDENTIAL_ENCRYPTION_KEY: z
      .string()
      .regex(/^[A-Za-z0-9+/]{43}=$/u)
      .optional(),
    AI_GATEWAY_API_KEY: z.string().trim().min(1).optional(),
    GOOGLE_GENERATIVE_AI_API_KEY: z.string().trim().min(1).optional(),
    GEMINI_API_KEY: z.string().trim().min(1).optional(),
    BETTER_AUTH_SECRET: betterAuthSecretSchema.default(developmentAuthSecret),
    BETTER_AUTH_URL: betterAuthUrlSchema.default("http://localhost:4001"),
    /** Browser SPA origin (`@timestate/timestate-web`) — CORS and Better Auth trustedOrigins. */
    TIMESTATE_WEB_ORIGIN: browserOriginSchema.default("http://localhost:4000"),
  })
  .refine(
    (env) => env.NODE_ENV !== "production" || env.BETTER_AUTH_SECRET !== developmentAuthSecret,
    { path: ["BETTER_AUTH_SECRET"], message: "Set an explicit BETTER_AUTH_SECRET in production" },
  );

export type TimestateApiEnv = z.infer<typeof timestateApiEnvSchema>;

export const timestateApiEnv = defineAppEnv(timestateApiEnvSchema);

/** Product SPA origins for CORS and Better Auth (not the API base URL). */
export function timestateApiDirectBrowserOrigins(
  env: Pick<TimestateApiEnv, "TIMESTATE_WEB_ORIGIN">,
): readonly string[] {
  return [env.TIMESTATE_WEB_ORIGIN];
}

/** One configured Web origin; direct MCP issuer remains the API origin. */
export function timestateApiBrowserOrigins(
  env: Pick<TimestateApiEnv, "TIMESTATE_WEB_ORIGIN">,
): readonly string[] {
  return timestateApiDirectBrowserOrigins(env);
}
