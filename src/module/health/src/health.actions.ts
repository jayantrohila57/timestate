import { defineModuleActions } from "@timestate/feature-actions";

/** Health module actions — mostly public checks; MCP opts in identity and non-AI dependency probes. */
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
      public: true,
      name: "session_whoami",
      readOnly: true,
      rpcPath: ["health", "session", "whoami"],
    },
  },

  {
    id: "ok.db",
    name: "PostgreSQL ok",
    description: "Read-only PostgreSQL health",
    resource: "db",
    operation: "ok",
    audit: false,
    mcp: { enabled: true, name: "health_db_ok", readOnly: true, rpcPath: ["health", "db", "ok"] },
  },
  {
    id: "summary.db",
    name: "PostgreSQL summary",
    description: "Read-only PostgreSQL health",
    resource: "db",
    operation: "summary",
    audit: false,
    mcp: {
      enabled: true,
      name: "health_db_summary",
      readOnly: true,
      rpcPath: ["health", "db", "summary"],
    },
  },
  {
    id: "ok.storage",
    name: "Object storage ok",
    description: "Read-only Object storage health",
    resource: "storage",
    operation: "ok",
    audit: false,
    mcp: {
      enabled: true,
      name: "health_storage_ok",
      readOnly: true,
      rpcPath: ["health", "storage", "ok"],
    },
  },
  {
    id: "summary.storage",
    name: "Object storage summary",
    description: "Read-only Object storage health",
    resource: "storage",
    operation: "summary",
    audit: false,
    mcp: {
      enabled: true,
      name: "health_storage_summary",
      readOnly: true,
      rpcPath: ["health", "storage", "summary"],
    },
  },
]);

export type HealthActionId = (typeof healthActions.actions)[number]["id"];
