import { describe, expect, it } from "vitest";
import { loadEnv } from "./env.js";

describe("loadEnv", () => {
  it("applies defaults", () => {
    expect(loadEnv({})).toEqual({
      NODE_ENV: "development",
      LOG_LEVEL: "info",
    });
  });

  it("parses overrides", () => {
    expect(
      loadEnv({
        NODE_ENV: "production",
        LOG_LEVEL: "warn",
      }),
    ).toEqual({
      NODE_ENV: "production",
      LOG_LEVEL: "warn",
    });
  });
});
