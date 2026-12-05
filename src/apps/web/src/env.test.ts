import { describe, expect, it } from "vitest";
import { envSchema, loadWebEnv } from "./env.js";

describe("web env", () => {
  it("schema supplies defaults", () => {
    expect(envSchema.parse({})).toEqual({
      NODE_ENV: "development",
      LOG_LEVEL: "info",
      PORT: 4001,
    });
  });

  it("loadWebEnv accepts overrides", () => {
    expect(loadWebEnv({ NODE_ENV: "test", LOG_LEVEL: "warn" })).toEqual({
      NODE_ENV: "test",
      LOG_LEVEL: "warn",
      PORT: 4001,
    });
  });
});
