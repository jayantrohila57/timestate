import { defineModuleActions } from "@timestate/feature-actions";

import { MCP_FIXTURE_TOOL_NAMES } from "./mcp-fixture.constants.js";

/** Module key matches oRPC router segment `fixture/*` (see `createMcpFixtureRouter`). */
export const mcpFixtureActions = defineModuleActions("fixture", [
  {
    id: "whoami.session",
    name: "Fixture session whoami",
    description: "Phase 8 MCP smoke: read caller session",
    resource: "session",
    operation: "whoami",
    audit: false,
    mcp: { enabled: true, name: MCP_FIXTURE_TOOL_NAMES.whoami, readOnly: true },
  },
  {
    id: "read.admin",
    name: "Fixture admin read",
    description: "Phase 8 MCP smoke: admin-only read",
    resource: "admin",
    operation: "read",
    audit: false,
    mcp: { enabled: true, name: MCP_FIXTURE_TOOL_NAMES.adminRead, readOnly: true },
  },
  {
    id: "ping.internal",
    name: "Fixture internal ping",
    description: "On the router but not exposed as an MCP tool",
    resource: "internal",
    operation: "ping",
    audit: false,
  },
]);

export type McpFixtureActionId = (typeof mcpFixtureActions.actions)[number]["id"];
