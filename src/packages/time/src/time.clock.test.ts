import { describe, expect, it } from "vitest";

import { createFixedClock, nowUtc } from "./time.clock.js";
import { toIsoUtc } from "./time.format.js";
import { parseIso } from "./time.parse.js";

describe("Clock", () => {
  it("returns fixed UTC instants", () => {
    const clock = createFixedClock(parseIso("2026-01-01T00:00:00.000Z"));
    expect(toIsoUtc(nowUtc(clock))).toBe("2026-01-01T00:00:00.000Z");
  });
});
