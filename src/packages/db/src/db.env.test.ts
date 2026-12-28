import { describe, expect, it } from "vitest";

import { databaseUrlSchema } from "./db.env.js";

describe("databaseUrlSchema", () => {
  it("accepts postgresql URLs", () => {
    expect(
      databaseUrlSchema.parse("postgresql://timestate:localdev@localhost:4003/timestate"),
    ).toBe("postgresql://timestate:localdev@localhost:4003/timestate");
  });

  it("rejects non-postgres URLs", () => {
    expect(() => databaseUrlSchema.parse("http://localhost:4003")).toThrow();
  });
});
