import { describe, expect, it } from "vitest";

import { parseIso } from "./time.parse.js";
import { inZone, isValidTimeZone } from "./time.zone.js";

describe("time zones", () => {
  it("validates IANA zones", () => {
    expect(isValidTimeZone("America/New_York")).toBe(true);
    expect(isValidTimeZone("Not/A_Zone")).toBe(false);
  });

  it("converts instant to zone wall time", () => {
    const utc = parseIso("2026-06-01T12:00:00.000Z");
    const ny = inZone(utc, "America/New_York");
    expect(ny.offset).toBe(-240);
  });
});
