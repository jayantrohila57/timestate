import { describe, expect, it } from "vitest";

import { parseWebClientEnv } from "./timestate-web.env.js";

describe("parseWebClientEnv", () => {
  it("defaults to same-origin API proxy for local dev", () => {
    expect(parseWebClientEnv({ MODE: "development" })).toEqual({
      MODE: "development",
      VITE_API_ORIGIN: "http://localhost:4000",
      VITE_WEB_ORIGIN: "http://localhost:4000",
    });
  });

  it("accepts explicit origin", () => {
    expect(
      parseWebClientEnv({ MODE: "test", VITE_API_ORIGIN: "http://api.example.test" }),
    ).toMatchObject({ VITE_API_ORIGIN: "http://api.example.test" });
  });
});
