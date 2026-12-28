import { describe, expect, it } from "vitest";

import { splitFirstDot } from "./utils.string.js";

describe("splitFirstDot", () => {
  it("splits on the first dot", () => {
    expect(splitFirstDot("create.bank")).toEqual(["create", "bank"]);
  });

  it("rejects missing segments", () => {
    expect(splitFirstDot(".bank")).toBeUndefined();
    expect(splitFirstDot("create.")).toBeUndefined();
    expect(splitFirstDot("create")).toBeUndefined();
  });
});
