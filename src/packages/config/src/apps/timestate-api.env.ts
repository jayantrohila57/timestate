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
    DIRECT_DATABASE_URL: databaseUrlSchema.optional(),
    VERCEL: z.enum(["1"]).optional(),
    OBJECT_STORAGE_PROVIDER: z.enum(["s3", "blob"]).default("s3"),
    QUEUE_PROVIDER: z.enum(["pgboss", "vercel"]).default("pgboss"),
    BLOB_STORE_ID: z.string().trim().min(1).optional(),
    BLOB_READ_WRITE_TOKEN: z.string().trim().min(1).optional(),
    // Optional reusable Redis rate-limit backend; use Neon-backed coordination until configured.
    UPSTASH_REDIS_REST_URL: z
      .url()
      .refine((value) => {
        const url = new URL(value);
        return (
          url.protocol === "https:" &&
          url.hostname.endsWith(".upstash.io") &&
          !url.username &&
          !url.password &&
          !url.port &&
          (url.pathname === "/" || url.pathname === "") &&
          !url.search &&
          !url.hash
        );
      }, "Use the designated HTTPS Upstash REST endpoint")
      .optional(),
    UPSTASH_REDIS_REST_TOKEN: z.string().trim().min(1).optional(),
    AI_PROVIDER_DEFAULT: z.enum(["ollama", "gateway", "google"]).optional(),
    AI_SHARED_CLOUD_ENABLED: z.enum(["true", "false"]).optional(),
    AI_GATEWAY_SYNTHETIC_FIXTURES_ENABLED: z.enum(["true", "false"]).optional(),
    AI_GOOGLE_PRIVATE_DATA_ALLOWED: z.enum(["true", "false"]).optional(),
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
    GOOGLE_CLIENT_ID: z.string().trim().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().trim().min(1).optional(),
    GITHUB_CLIENT_ID: z.string().trim().min(1).optional(),
    GITHUB_CLIENT_SECRET: z.string().trim().min(1).optional(),
    RESEND_API_KEY: z.string().trim().min(1).optional(),
    AUTH_EMAIL_FROM: z.string().trim().min(1).optional(),
    AUTH_DEV_MAGIC_LINK_EMAIL: z.email().optional(),
    AUTH_ALPHA_TEST_EMAIL: z.email().optional(),
    BETTER_AUTH_SECRET: betterAuthSecretSchema.default(developmentAuthSecret),
    BETTER_AUTH_URL: betterAuthUrlSchema.default("http://localhost:4001"),
    /** Browser SPA origin (`@timestate/timestate-web`) — CORS and Better Auth trustedOrigins. */
    TIMESTATE_WEB_ORIGIN: browserOriginSchema.default("http://localhost:4000"),
  })
  .refine(
    (env) =>
      env.OBJECT_STORAGE_PROVIDER !== "blob" ||
      Boolean(env.BLOB_STORE_ID || env.BLOB_READ_WRITE_TOKEN),
    {
      path: ["BLOB_STORE_ID"],
      message: "Private Blob storage requires a store ID or explicit read-write token",
    },
  )
  .refine(
    (env) =>
      env.VERCEL !== "1" ||
      (env.OBJECT_STORAGE_PROVIDER === "blob" && env.QUEUE_PROVIDER === "vercel"),
    {
      path: ["OBJECT_STORAGE_PROVIDER"],
      message: "Vercel deployment requires Blob storage and Vercel Queues",
    },
  )
  .refine(
    (env) =>
      env.VERCEL !== "1" ||
      !["localhost", "127.0.0.1", "[::1]"].includes(new URL(env.DATABASE_URL).hostname),
    {
      path: ["DATABASE_URL"],
      message: "Vercel deployment requires a cloud database",
    },
  )
  .refine(
    (env) => {
      if (env.VERCEL !== "1") return true;
      const auth = new URL(env.BETTER_AUTH_URL);
      const web = new URL(env.TIMESTATE_WEB_ORIGIN);
      return (
        env.NODE_ENV === "production" &&
        auth.protocol === "https:" &&
        web.protocol === "https:" &&
        auth.origin === web.origin
      );
    },
    {
      path: ["BETTER_AUTH_URL"],
      message: "Hosted authentication requires a same-origin HTTPS web and API",
    },
  )
  .refine(
    (env) => {
      if (env.VERCEL !== "1") return true;
      return [env.DATABASE_URL, env.DIRECT_DATABASE_URL].every((value) => {
        if (!value) return false;
        const url = new URL(value);
        return (
          !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
          ["require", "verify-ca", "verify-full"].includes(url.searchParams.get("sslmode") ?? "")
        );
      });
    },
    {
      path: ["DIRECT_DATABASE_URL"],
      message: "Hosted database connections require explicit encrypted pooled and direct URLs",
    },
  )
  .refine((env) => Boolean(env.UPSTASH_REDIS_REST_URL) === Boolean(env.UPSTASH_REDIS_REST_TOKEN), {
    path: ["UPSTASH_REDIS_REST_URL"],
    message: "Configure both Upstash REST credentials",
  })
  .refine((env) => env.NODE_ENV !== "production" || env.AI_PROVIDER_DEFAULT !== "ollama", {
    path: ["AI_PROVIDER_DEFAULT"],
    message: "Ollama is development only",
  })
  .refine(
    (env) =>
      env.VERCEL !== "1" ||
      env.AI_GATEWAY_SYNTHETIC_FIXTURES_ENABLED !== "true" ||
      Boolean(env.AUTH_ALPHA_TEST_EMAIL),
    {
      path: ["AUTH_ALPHA_TEST_EMAIL"],
      message: "Hosted fictional testing requires an approved sign-in account",
    },
  )
  .refine((env) => env.NODE_ENV !== "production" || !env.AUTH_DEV_MAGIC_LINK_EMAIL, {
    path: ["AUTH_DEV_MAGIC_LINK_EMAIL"],
    message: "Local test mailbox is forbidden in production",
  })
  .refine((env) => Boolean(env.GOOGLE_CLIENT_ID) === Boolean(env.GOOGLE_CLIENT_SECRET), {
    path: ["GOOGLE_CLIENT_ID"],
    message: "Configure both Google OAuth credentials",
  })
  .refine((env) => Boolean(env.GITHUB_CLIENT_ID) === Boolean(env.GITHUB_CLIENT_SECRET), {
    path: ["GITHUB_CLIENT_ID"],
    message: "Configure both GitHub OAuth credentials",
  })
  .refine((env) => Boolean(env.RESEND_API_KEY) === Boolean(env.AUTH_EMAIL_FROM), {
    path: ["RESEND_API_KEY"],
    message: "Configure Resend key and verified sender together",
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
