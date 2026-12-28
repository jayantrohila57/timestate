import { defineModuleActions } from "@timestate/feature-actions";

export const userActions = defineModuleActions("user", [
  {
    id: "list.user",
    name: "List users",
    description: "List administrator-visible users",
    resource: "user",
    operation: "list",
    audit: false,
    mcp: {
      enabled: true,
      name: "admin_usersList",
      readOnly: true,
      rpcPath: ["admin", "usersList"],
    },
  },

  {
    id: "get.user",
    name: "Get user",
    description: "Read safe user details",
    resource: "user",
    operation: "get",
    audit: false,
    mcp: { enabled: true, name: "admin_userGet", readOnly: true, rpcPath: ["admin", "userGet"] },
  },

  {
    id: "suspend.user",
    name: "Suspend user",
    description: "Suspend target and revoke sessions",
    resource: "user",
    operation: "suspend",
    audit: true,
    mcp: { enabled: true, name: "admin_suspend", readOnly: false, rpcPath: ["admin", "suspend"] },
  },

  {
    id: "unsuspend.user",
    name: "Unsuspend user",
    description: "Remove target suspension",
    resource: "user",
    operation: "unsuspend",
    audit: true,
    mcp: {
      enabled: true,
      name: "admin_unsuspend",
      readOnly: false,
      rpcPath: ["admin", "unsuspend"],
    },
  },
]);
