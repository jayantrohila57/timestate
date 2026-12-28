import { describe, expect, it } from "vitest";

import { parseConsoleClientEnv } from "./timestate-console.env.js";

describe("parseConsoleClientEnv", () => {
  it("defaults API origin for local dev", () => {
    expect(parseConsoleClientEnv({ MODE: "development" })).toEqual({
      MODE: "development",
      VITE_API_ORIGIN: "http://localhost:4001",
      VITE_AUTH_ORIGIN: "http://localhost:4008",
      VITE_WEB_ORIGIN: "http://localhost:4000",
      VITE_CONSOLE_ORIGIN: "http://localhost:4007",
    });
  });
});
