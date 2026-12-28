import { describe, expect, it } from "vitest";

import { mcpFixtureActionRegistry, mcpFixtureActions } from "./index.js";

describe("@timestate/module/mcp/fixture", () => {
  it("registers MCP smoke actions", () => {
    expect(mcpFixtureActions.module).toBe("fixture");
    expect(mcpFixtureActionRegistry.has("whoami.session")).toBe(true);
    expect(mcpFixtureActionRegistry.get("read.admin")?.mcp?.enabled).toBe(true);
  });
});
