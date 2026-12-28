import { describe, expect, it } from "vitest";

import { ERROR_CODES } from "./errors.codes.js";

describe("ERROR_CODES", () => {
  it("uses unique string values", () => {
    const values = Object.values(ERROR_CODES);
    expect(new Set(values).size).toBe(values.length);
  });
});
