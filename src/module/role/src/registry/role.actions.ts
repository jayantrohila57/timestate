import { defineModuleActions } from "@timestate/feature-actions";

export const roleActions = defineModuleActions("role", [
  {
    id: "set.userroles",
    name: "Set user roles",
    description: "Replace target user role set",
    resource: "userroles",
    operation: "set",
    audit: true,
    mcp: { enabled: true, name: "admin_rolesSet", readOnly: false, rpcPath: ["admin", "rolesSet"] },
  },

  {
    id: "list.role",
    name: "List roles",
    description: "Read static role permission definitions",
    resource: "role",
    operation: "list",
    audit: false,
    mcp: {
      enabled: true,
      name: "admin_rolesList",
      readOnly: true,
      rpcPath: ["admin", "rolesList"],
    },
  },

  {
    id: "get.role",
    name: "Get role",
    description: "Read static role permissions",
    resource: "role",
    operation: "get",
    audit: false,
    mcp: { enabled: true, name: "admin_roleGet", readOnly: true, rpcPath: ["admin", "roleGet"] },
  },
]);
