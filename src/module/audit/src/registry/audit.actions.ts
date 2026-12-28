import { defineModuleActions } from "@timestate/feature-actions";

export const auditActions = defineModuleActions("audit", [
  {
    id: "list.audit",
    name: "List audits",
    description: "Administrative audit listing",
    resource: "audit",
    operation: "list",
    audit: false,
    mcp: {
      enabled: true,
      name: "activity_auditList",
      readOnly: true,
      rpcPath: ["activity", "auditList"],
    },
  },
  {
    id: "get.audit",
    name: "Get audit",
    description: "Administrative audit detail",
    resource: "audit",
    operation: "get",
    audit: false,
    mcp: {
      enabled: true,
      name: "activity_auditGet",
      readOnly: true,
      rpcPath: ["activity", "auditGet"],
    },
  },
  {
    id: "stats.audits",
    name: "Audits stats",
    description: "Authenticated audits statistics",
    resource: "audits",
    operation: "stats",
    audit: false,
    mcp: { enabled: true, name: "stats_audits", readOnly: true, rpcPath: ["stats", "audits"] },
  },
]);
