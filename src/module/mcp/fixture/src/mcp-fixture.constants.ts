/** oRPC procedure ids on `createMcpFixtureRouter`. */
export const MCP_FIXTURE_PROCEDURES = {
  sessionWhoami: "fixture.session.whoami",
  adminRead: "fixture.admin.read",
  internalPing: "fixture.internal.ping",
} as const;

export const MCP_FIXTURE_TOOL_NAMES = {
  whoami: "fixture_whoami",
  adminRead: "fixture_admin_read",
  internalPing: "fixture_internal_ping",
} as const;

export const MCP_FIXTURE_ROLES = {
  admin: "admin",
} as const;

export const MCP_FIXTURE_ADMIN_READ_SECRET = "admin-ok" as const;
