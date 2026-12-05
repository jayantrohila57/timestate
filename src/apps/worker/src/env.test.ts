import { describe, expect, it } from "vitest";
import { envSchema, loadWorkerEnv } from "./env.js";

describe("worker env", () => {
  it("schema supplies defaults", () => {
    expect(envSchema.parse({})).toEqual({
      NODE_ENV: "development",
      LOG_LEVEL: "info",
      WORKER_MESSAGE: "hello world",
      PORT: 4002,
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
    });
  });
});
