import { describe, expect, it } from "vitest";

import { alphaAccountAllowed } from "./auth.alpha.js";

describe("fictional alpha account access", () => {
  it("requires the exact approved and verified account when configured", () => {
    expect(alphaAccountAllowed(undefined, "other@example.invalid", false)).toBe(true);
    const allowed = "qa@example.invalid";
    expect(alphaAccountAllowed(allowed, "QA@example.invalid", true)).toBe(true);
    expect(alphaAccountAllowed(allowed, allowed, false)).toBe(false);
    expect(alphaAccountAllowed(allowed, "other@example.invalid", true)).toBe(false);
  });
});
