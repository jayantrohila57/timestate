import { describe, expect, it } from "vitest";
import { envSchema, loadWebEnv } from "./env.js";

describe("web env", () => {
  it("schema supplies defaults", () => {
    expect(envSchema.parse({})).toEqual({
      NODE_ENV: "development",
      LOG_LEVEL: "info",
      PORT: 4001,
      DATABASE_URL: "postgresql://timestate:localdev@localhost:4003/timestate",
      S3_ENDPOINT: "http://localhost:4004",
      S3_ACCESS_KEY_ID: "timestate",
      S3_SECRET_ACCESS_KEY: "localdev",
      S3_REGION: "us-east-1",
      S3_BUCKET: "timestate",
      OLLAMA_BASE_URL: "http://localhost:4006",
      BETTER_AUTH_SECRET: "timestate-local-dev-auth-secret-0001",
      BETTER_AUTH_URL: "http://localhost:4001",
    });
  });

  it("loadWebEnv accepts overrides", () => {
    expect(loadWebEnv({ NODE_ENV: "test", LOG_LEVEL: "warn" })).toEqual({
      NODE_ENV: "test",
      LOG_LEVEL: "warn",
      PORT: 4001,
      DATABASE_URL: "postgresql://timestate:localdev@localhost:4003/timestate",
      S3_ENDPOINT: "http://localhost:4004",
      S3_ACCESS_KEY_ID: "timestate",
      S3_SECRET_ACCESS_KEY: "localdev",
      S3_REGION: "us-east-1",
      S3_BUCKET: "timestate",
      OLLAMA_BASE_URL: "http://localhost:4006",
      BETTER_AUTH_SECRET: "timestate-local-dev-auth-secret-0001",
      BETTER_AUTH_URL: "http://localhost:4001",
    });
  });
});
