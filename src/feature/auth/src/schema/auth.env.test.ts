import { describe, expect, it } from "vitest";

import { betterAuthSecretSchema, betterAuthUrlSchema } from "./auth.env.js";

describe("betterAuthSecretSchema", () => {
  it("requires 32+ characters", () => {
    expect(betterAuthSecretSchema.safeParse("a".repeat(31)).success).toBe(false);
    expect(betterAuthSecretSchema.safeParse("a".repeat(32)).success).toBe(true);
  });
});

describe("betterAuthUrlSchema", () => {
  it("accepts http urls", () => {
    expect(betterAuthUrlSchema.safeParse("http://localhost:4001").success).toBe(true);
  });
});
