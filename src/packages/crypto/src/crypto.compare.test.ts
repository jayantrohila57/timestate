import { describe, expect, it } from "vitest";

import { secureCompare, secureCompareStrings } from "./crypto.compare.js";

describe("secureCompare", () => {
  it("returns true for equal buffers", () => {
    expect(secureCompare(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]))).toBe(true);
  });

  it("returns false for different lengths or values", () => {
    expect(secureCompare(new Uint8Array([1]), new Uint8Array([1, 2]))).toBe(false);
    expect(secureCompare(new Uint8Array([1]), new Uint8Array([2]))).toBe(false);
  });
});

describe("secureCompareStrings", () => {
  it("compares utf-8 bytes", () => {
    expect(secureCompareStrings("alpha", "alpha")).toBe(true);
    expect(secureCompareStrings("alpha", "beta")).toBe(false);
  });
});
