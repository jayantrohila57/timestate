import { describe, expect, it } from "vitest";
import { getAuthClient } from "@/core/auth/client";

describe("auth client wiring", () => {
  it("constructs a Better Auth react client", () => {
    const client = getAuthClient();
    expect(client.signIn.email).toBeTypeOf("function");
    expect(client.signOut).toBeTypeOf("function");
  });
});
