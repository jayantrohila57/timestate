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
    BETTER_AUTH_SECRET: betterAuthSecretSchema.default(developmentAuthSecret),
    BETTER_AUTH_URL: betterAuthUrlSchema.default("http://localhost:4001"),
    /** Browser SPA origin (`@timestate/timestate-web`) — CORS and Better Auth trustedOrigins. */
    TIMESTATE_WEB_ORIGIN: browserOriginSchema.default("http://localhost:4000"),
    /** Admin console origin (`@timestate/timestate-console`). */
    TIMESTATE_CONSOLE_ORIGIN: browserOriginSchema.default("http://localhost:4007"),
    /** Central sign-in and account browser origin. */
    TIMESTATE_AUTH_ORIGIN: browserOriginSchema.default("http://localhost:4008"),
    /** Optional exact local browser gateway; never an alternate MCP issuer. */
    TIMESTATE_GATEWAY_ORIGIN: z
      .enum(["http://timestate.localhost", "https://timestate.localhost"])
      .optional(),
  })
  .refine(
    (env) => env.NODE_ENV !== "production" || env.BETTER_AUTH_SECRET !== developmentAuthSecret,
    { path: ["BETTER_AUTH_SECRET"], message: "Set an explicit BETTER_AUTH_SECRET in production" },
  );

export type TimestateApiEnv = z.infer<typeof timestateApiEnvSchema>;

export const timestateApiEnv = defineAppEnv(timestateApiEnvSchema);

/** Product SPA origins for CORS and Better Auth (not the API base URL). */
export function timestateApiDirectBrowserOrigins(
  env: Pick<
    TimestateApiEnv,
    "TIMESTATE_WEB_ORIGIN" | "TIMESTATE_CONSOLE_ORIGIN" | "TIMESTATE_AUTH_ORIGIN"
  >,
): readonly string[] {
  return [env.TIMESTATE_WEB_ORIGIN, env.TIMESTATE_CONSOLE_ORIGIN, env.TIMESTATE_AUTH_ORIGIN];
}

/** Browser-only gateway adds one exact origin without changing direct MCP authorization. */
export function timestateApiBrowserOrigins(
  env: Pick<
    TimestateApiEnv,
    | "TIMESTATE_WEB_ORIGIN"
    | "TIMESTATE_CONSOLE_ORIGIN"
    | "TIMESTATE_AUTH_ORIGIN"
    | "TIMESTATE_GATEWAY_ORIGIN"
  >,
): readonly string[] {
  const direct = timestateApiDirectBrowserOrigins(env);
  return env.TIMESTATE_GATEWAY_ORIGIN
    ? [...new Set([...direct, env.TIMESTATE_GATEWAY_ORIGIN])]
    : direct;
}
