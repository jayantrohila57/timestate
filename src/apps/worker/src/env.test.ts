import { describe, expect, it } from "vitest";
import { envSchema, loadWorkerEnv } from "./env.js";

describe("worker env", () => {
  it("schema supplies defaults", () => {
    expect(envSchema.parse({})).toEqual({
      NODE_ENV: "development",
      LOG_LEVEL: "info",
      WORKER_MESSAGE: "hello world",
      PORT: 4002,
      DATABASE_URL: "postgresql://timestate:localdev@localhost:4003/timestate",
      S3_ENDPOINT: "http://localhost:4004",
      S3_ACCESS_KEY_ID: "timestate",
      S3_SECRET_ACCESS_KEY: "localdev",
      S3_REGION: "us-east-1",
      S3_BUCKET: "timestate",
    });
  });

  it("loadWorkerEnv accepts overrides", () => {
    expect(
      loadWorkerEnv({ WORKER_MESSAGE: "custom", NODE_ENV: "test", LOG_LEVEL: "warn" }),
    ).toEqual({
      NODE_ENV: "test",
      LOG_LEVEL: "warn",
      WORKER_MESSAGE: "custom",
      PORT: 4002,
      DATABASE_URL: "postgresql://timestate:localdev@localhost:4003/timestate",
      S3_ENDPOINT: "http://localhost:4004",
      S3_ACCESS_KEY_ID: "timestate",
      S3_SECRET_ACCESS_KEY: "localdev",
      S3_REGION: "us-east-1",
      S3_BUCKET: "timestate",
    });
  });
});
