import { describe, expect, it } from "vitest";

import {
  ianaTimeZoneSchema,
  isoDateTimeStringSchema,
  parsedIsoDateTimeSchema,
} from "./time.schema.js";

describe("isoDateTimeStringSchema", () => {
  it("accepts valid ISO strings", () => {
    expect(isoDateTimeStringSchema.safeParse("2026-01-01T00:00:00.000Z").success).toBe(true);
    expect(isoDateTimeStringSchema.safeParse("bad").success).toBe(false);
  });
});

describe("parsedIsoDateTimeSchema", () => {
  it("parses to DateTime", () => {
    const parsed = parsedIsoDateTimeSchema.parse("2026-01-01T00:00:00.000Z");
    expect(parsed.isValid).toBe(true);
    expect(parsed.toUTC().toISO()).toBe("2026-01-01T00:00:00.000Z");
  });
});

describe("ianaTimeZoneSchema", () => {
  it("validates zones", () => {
    expect(ianaTimeZoneSchema.safeParse("UTC").success).toBe(true);
    expect(ianaTimeZoneSchema.safeParse("Invalid").success).toBe(false);
  });
});
