import { describe, expect, it } from "vitest";

import { BETTER_AUTH_DEFAULT_ROLE, parseBetterAuthRoles } from "./auth.roles.js";

describe("parseBetterAuthRoles", () => {
  it("defaults missing role to user", () => {
    expect(parseBetterAuthRoles(undefined)).toEqual([BETTER_AUTH_DEFAULT_ROLE]);
    expect(parseBetterAuthRoles("")).toEqual([BETTER_AUTH_DEFAULT_ROLE]);
  });

  it("splits comma-separated roles", () => {
    expect(parseBetterAuthRoles("admin,viewer")).toEqual(["admin", "viewer"]);
    expect(parseBetterAuthRoles(" admin ")).toEqual(["admin"]);
  });
});
