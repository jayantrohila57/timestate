import { defineModuleActions } from "@timestate/feature-actions";

export const sessionActions = defineModuleActions("session", [
  {
    id: "list.usersessions",
    name: "List user sessions",
    description: "Read safe target session summaries",
    resource: "usersessions",
    operation: "list",
    audit: false,
    mcp: {
      enabled: true,
      name: "admin_sessionsList",
      readOnly: true,
      rpcPath: ["admin", "sessionsList"],
    },
  },

  {
    id: "revoke.usersession",
    name: "Revoke user session",
    description: "Revoke one target session",
    resource: "usersession",
    operation: "revoke",
    audit: true,
    mcp: {
      enabled: true,
      name: "admin_sessionRevoke",
      readOnly: false,
      rpcPath: ["admin", "sessionRevoke"],
    },
  },

  {
    id: "revoke.usersessions",
    name: "Revoke all user sessions",
    description: "Revoke all target sessions",
    resource: "usersessions",
    operation: "revoke",
    audit: true,
    mcp: {
      enabled: true,
      name: "admin_sessionsRevoke",
      readOnly: false,
      rpcPath: ["admin", "sessionsRevoke"],
    },
  },
]);
