import { describe, expect, it } from "vitest";

import { findDuplicateId } from "./utils.duplicate-id.js";

describe("findDuplicateId", () => {
  it("returns undefined when all ids are unique", () => {
    expect(findDuplicateId(["a", "b", "c"])).toBeUndefined();
  });

  it("returns the first duplicate", () => {
    expect(findDuplicateId(["a", "b", "a", "b"])).toBe("a");
  });
});
