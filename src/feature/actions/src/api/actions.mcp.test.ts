import { describe, expect, it } from "vitest";

import { createActionRegistry, defineModuleActions } from "../core/actions.registry.js";
import { collectMcpAllowedProcedurePaths, defaultRpcPathForAction } from "./actions.mcp.js";

const healthActions = defineModuleActions("health", [
  {
    id: "whoami.session",
    name: "Session whoami",
    description: "RPC session smoke",
    resource: "session",
    operation: "whoami",
    audit: false,
    mcp: { enabled: true, name: "session_whoami", readOnly: true },
  },
]);

const bankActions = defineModuleActions("bank", [
  {
    id: "list.bank",
    name: "List banks",
    description: "List banks",
    resource: "bank",
    operation: "list",
    audit: false,
  },
]);

describe("defaultRpcPathForAction", () => {
  it("maps module/resource/operation to router segments", () => {
    const registry = createActionRegistry(healthActions, bankActions);
    const whoami = registry.require("whoami.session");
    expect(defaultRpcPathForAction(whoami)).toEqual(["health", "session", "whoami"]);

    const list = registry.require("list.bank");
    expect(defaultRpcPathForAction(list)).toEqual(["bank", "list"]);
  });
});

describe("collectMcpAllowedProcedurePaths", () => {
  it("includes only mcp.enabled actions", () => {
    const registry = createActionRegistry(healthActions, bankActions);
    expect(collectMcpAllowedProcedurePaths(registry)).toEqual(new Set(["health/session/whoami"]));
  });
});
