import { describe, expect, it } from "vitest";

import {
  betterAuthSecretSchema,
  betterAuthUrlSchema,
  timestateApiEnv,
  timestateApiEnvSchema,
} from "./timestate-api.env.js";

const expectedDefaults = {
  NODE_ENV: "development",
  LOG_LEVEL: "info",
  PORT: 4001,
  HOSTNAME: "0.0.0.0",
  DATABASE_URL: "postgresql://timestate:localdev@localhost:4003/timestate",
  OBJECT_STORAGE_PROVIDER: "s3",
  QUEUE_PROVIDER: "pgboss",
  S3_ENDPOINT: "http://localhost:4004",
  S3_ACCESS_KEY_ID: "timestate",
  S3_SECRET_ACCESS_KEY: "localdev",
  S3_REGION: "us-east-1",
  S3_BUCKET: "timestate",
  OLLAMA_BASE_URL: "http://localhost:4006",
  BETTER_AUTH_SECRET: "timestate-local-dev-auth-secret-0001",
  BETTER_AUTH_URL: "http://localhost:4001",
  TIMESTATE_WEB_ORIGIN: "http://localhost:4000",
};

describe("timestateApiEnvSchema", () => {
  it("requires a non-default auth secret in production", () => {
    expect(timestateApiEnvSchema.safeParse({ NODE_ENV: "production" }).success).toBe(false);
    expect(
      timestateApiEnvSchema.safeParse({
        NODE_ENV: "production",
        BETTER_AUTH_SECRET: "a".repeat(32),
      }).success,
    ).toBe(true);
  });

  it("requires real cloud services on Vercel", () => {
    const cloud = {
      NODE_ENV: "production",
      VERCEL: "1",
      BETTER_AUTH_SECRET: "a".repeat(32),
      DATABASE_URL: "postgresql://user:example@database.example.invalid/db?sslmode=require",
      DIRECT_DATABASE_URL: "postgresql://user:example@direct.example.invalid/db?sslmode=require",
      BETTER_AUTH_URL: "https://app.example.invalid",
      TIMESTATE_WEB_ORIGIN: "https://app.example.invalid",
      OBJECT_STORAGE_PROVIDER: "blob",
      QUEUE_PROVIDER: "vercel",
      BLOB_STORE_ID: "store_example",
    };
    expect(timestateApiEnvSchema.safeParse(cloud).success).toBe(true);
    expect(
      timestateApiEnvSchema.safeParse({ ...cloud, AI_GATEWAY_SYNTHETIC_FIXTURES_ENABLED: "true" })
        .success,
    ).toBe(false);
    expect(
      timestateApiEnvSchema.safeParse({
        ...cloud,
        AI_GATEWAY_SYNTHETIC_FIXTURES_ENABLED: "true",
        AUTH_ALPHA_TEST_EMAIL: "qa@example.invalid",
      }).success,
    ).toBe(true);
    for (const patch of [
      { BLOB_STORE_ID: undefined },
      { OBJECT_STORAGE_PROVIDER: "s3" },
      { QUEUE_PROVIDER: "pgboss" },
      { DATABASE_URL: "postgresql://user:example@localhost/db" },
      { DIRECT_DATABASE_URL: undefined },
      { BETTER_AUTH_URL: "http://app.example.invalid" },
      { TIMESTATE_WEB_ORIGIN: "https://other.example.invalid" },
    ]) {
      expect(timestateApiEnvSchema.safeParse({ ...cloud, ...patch }).success).toBe(false);
    }
  });

  it("requires an HTTPS Upstash endpoint paired with its server-only token", () => {
    const pair = {
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "synthetic",
    };
    expect(timestateApiEnvSchema.safeParse(pair).success).toBe(true);
    expect(
      timestateApiEnvSchema.safeParse({ UPSTASH_REDIS_REST_URL: pair.UPSTASH_REDIS_REST_URL })
        .success,
    ).toBe(false);
    expect(
      timestateApiEnvSchema.safeParse({
        ...pair,
        UPSTASH_REDIS_REST_URL: "https://upstash.io.example.invalid",
      }).success,
    ).toBe(false);
    expect(
      timestateApiEnvSchema.safeParse({
        ...pair,
        UPSTASH_REDIS_REST_URL: "http://example.upstash.io",
      }).success,
    ).toBe(false);
  });

  it("supplies defaults", () => {
    expect(timestateApiEnvSchema.parse({})).toEqual(expectedDefaults);
  });
});

describe("timestateApiEnv.load", () => {
  it("accepts overrides", () => {
    const env = timestateApiEnv.load(
      { rootDir: "/tmp/nonexistent-app-root" },
      {
        NODE_ENV: "test",
        LOG_LEVEL: "warn",
      },
    );
    expect(env).toEqual({
      ...expectedDefaults,
      NODE_ENV: "test",
      LOG_LEVEL: "warn",
    });
  });
});

describe("betterAuthSecretSchema", () => {
  it("requires 32+ characters", () => {
    expect(betterAuthSecretSchema.safeParse("a".repeat(31)).success).toBe(false);
    expect(betterAuthSecretSchema.safeParse("a".repeat(32)).success).toBe(true);
  });
});

describe("betterAuthUrlSchema", () => {
  it("accepts http urls", () => {
    expect(betterAuthUrlSchema.safeParse("http://localhost:4001").success).toBe(true);
  });
});
