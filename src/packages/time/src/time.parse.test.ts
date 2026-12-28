import { describe, expect, it } from "vitest";

import { toIsoUtc } from "./time.format.js";
import { parseIso, tryParseIso } from "./time.parse.js";

describe("parseIso", () => {
  it("parses Z and offset timestamps", () => {
    expect(toIsoUtc(parseIso("2026-06-01T12:00:00.000Z"))).toBe("2026-06-01T12:00:00.000Z");
    expect(toIsoUtc(parseIso("2026-06-01T17:30:00+05:30"))).toBe("2026-06-01T12:00:00.000Z");
  });

  it("throws on invalid input", () => {
    expect(() => parseIso("not-a-date")).toThrow(/Invalid ISO/);
    expect(tryParseIso("not-a-date")).toBeUndefined();
  });
});
