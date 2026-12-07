import { defineModuleActions } from "@timestate/feature-actions";

/** Health module actions — mostly public checks; MCP opts in session whoami. */
export const healthActions = defineModuleActions("health", [
  {
    id: "whoami.session",
    name: "Session whoami",
    description: "Report whether the caller is authenticated (health.session.whoami)",
    resource: "session",
    operation: "whoami",
    audit: false,
    mcp: {
      enabled: true,
      name: "session_whoami",
      readOnly: true,
      rpcPath: ["health", "session", "whoami"],
    },
  },
]);

export type HealthActionId = (typeof healthActions.actions)[number]["id"];
