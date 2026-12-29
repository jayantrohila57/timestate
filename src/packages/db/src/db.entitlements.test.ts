import { describe, expect, it } from "vitest";

import { resolveUserEntitlements } from "./db.entitlements.js";

describe("default alpha entitlements", () => {
  it("enforces a decimal 512 MB storage allowance for every owner independently", () => {
    expect(resolveUserEntitlements("owner-one")).toEqual({
      storageBytes: 512_000_000,
      aiTokens: 2_000_000,
    });
    expect(resolveUserEntitlements("owner-two").storageBytes).toBe(512_000_000);
  });
});
