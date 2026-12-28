import { describe, expect, it } from "vitest";

import { generateSecureHex, generateSecureToken } from "./crypto.random.js";

describe("generateSecureToken", () => {
  it("returns url-safe tokens with requested entropy", () => {
    const a = generateSecureToken(32);
    const b = generateSecureToken(32);
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(generateSecureToken(16).length).toBeGreaterThan(16);
  });
});

describe("generateSecureHex", () => {
  it("returns hex of twice the byte length", () => {
    expect(generateSecureHex(8)).toHaveLength(16);
  });
});
