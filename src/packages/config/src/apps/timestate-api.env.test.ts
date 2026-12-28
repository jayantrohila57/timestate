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
  S3_ENDPOINT: "http://localhost:4004",
  S3_ACCESS_KEY_ID: "timestate",
  S3_SECRET_ACCESS_KEY: "localdev",
  S3_REGION: "us-east-1",
  S3_BUCKET: "timestate",
  OLLAMA_BASE_URL: "http://localhost:4006",
  BETTER_AUTH_SECRET: "timestate-local-dev-auth-secret-0001",
  BETTER_AUTH_URL: "http://localhost:4001",
  TIMESTATE_WEB_ORIGIN: "http://localhost:4000",
  TIMESTATE_CONSOLE_ORIGIN: "http://localhost:4007",
  TIMESTATE_AUTH_ORIGIN: "http://localhost:4008",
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
