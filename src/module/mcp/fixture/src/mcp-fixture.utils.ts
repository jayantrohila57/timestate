import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { WhoamiData } from "./session/whoami/whoami.schema.js";

import { MCP_FIXTURE_ROLES } from "./mcp-fixture.constants.js";

export function mcpFixtureWhoamiData(context: TimestateRpcContext): WhoamiData {
  const user = context.user;
  return {
    authenticated: user !== null,
    userId: user?.id ?? null,
    roles: user ? [...user.roles] : [],
  };
}

export function mcpFixtureCallerIsAdmin(roles: readonly string[] | undefined): boolean {
  return roles?.includes(MCP_FIXTURE_ROLES.admin) ?? false;
}
