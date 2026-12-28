import { describe, expect, it } from "vitest";

import { createMcpProcedureFilter, mcpPathSetFromList } from "./mcp.filter.js";

describe("createMcpProcedureFilter", () => {
  it("allows only listed paths", () => {
    const allowed = mcpPathSetFromList([["health", "session", "whoami"]]);
    const filter = createMcpProcedureFilter(allowed);
    expect(filter({} as never, ["health", "session", "whoami"])).toBe(true);
    expect(filter({} as never, ["health", "db", "ok"])).toBe(false);
  });
});
