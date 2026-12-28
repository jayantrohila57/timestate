import { describe, expect, it } from "vitest";

import { parseWebClientEnv } from "./timestate-web.env.js";

describe("parseWebClientEnv", () => {
  it("defaults API origin for local dev", () => {
    expect(parseWebClientEnv({ MODE: "development" })).toEqual({
      MODE: "development",
      VITE_API_ORIGIN: "http://localhost:4001",
      VITE_AUTH_ORIGIN: "http://localhost:4008",
      VITE_WEB_ORIGIN: "http://localhost:4000",
      VITE_CONSOLE_ORIGIN: "http://localhost:4007",
    });
  });

  it("accepts explicit origin", () => {
    expect(
      parseWebClientEnv({ MODE: "test", VITE_API_ORIGIN: "http://api.example.test" }),
    ).toMatchObject({ VITE_API_ORIGIN: "http://api.example.test" });
  });
});
