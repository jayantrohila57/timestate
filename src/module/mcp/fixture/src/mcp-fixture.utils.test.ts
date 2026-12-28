import { describe, expect, it } from "vitest";

import { MCP_FIXTURE_ROLES } from "./mcp-fixture.constants.js";
import { mcpFixtureCallerIsAdmin, mcpFixtureWhoamiData } from "./mcp-fixture.utils.js";

describe("mcp-fixture.utils", () => {
  it("maps session identity for anonymous callers", () => {
    expect(mcpFixtureWhoamiData({ user: null } as never)).toEqual({
      authenticated: false,
      userId: null,
      roles: [],
    });
  });

  it("detects admin roles", () => {
    expect(mcpFixtureCallerIsAdmin([MCP_FIXTURE_ROLES.admin])).toBe(true);
    expect(mcpFixtureCallerIsAdmin([])).toBe(false);
  });
});
