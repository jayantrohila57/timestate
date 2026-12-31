import { defineModuleActions } from "@timestate/feature-actions";

export const activityActions = defineModuleActions("activity", [
  {
    id: "list.activity",
    name: "List activities",
    description: "List authenticated actor's activities",
    resource: "activity",
    operation: "list",
    audit: false,
    mcp: {
      enabled: true,
      name: "activity_activityList",
      readOnly: true,
      rpcPath: ["activity", "activityList"],
    },
  },
  {
    id: "get.activity",
    name: "Get activity",
    description: "Get authenticated actor's activity",
    resource: "activity",
    operation: "get",
    audit: false,
    mcp: {
      enabled: true,
      name: "activity_activityGet",
      readOnly: true,
      rpcPath: ["activity", "activityGet"],
    },
  },
  {
    id: "stats.activities",
    name: "Activities stats",
    description: "Authenticated activities statistics",
    resource: "activities",
    operation: "stats",
    audit: false,
    mcp: {
      enabled: true,
      name: "stats_activities",
      readOnly: true,
      rpcPath: ["stats", "activities"],
    },
  },
  {
    id: "invoke.mcp",
    name: "Invoke MCP tool",
    description: "Record the result of an authenticated MCP tool call without arguments or results",
    resource: "mcp",
    operation: "invoke",
    audit: true,
  },
  {
    id: "report.preferencechange",
    name: "Report browser preference change",
    description:
      "Record the authenticated actor's browser-reported preference change, without preference values",
    resource: "preferencechange",
    operation: "report",
    audit: true,
  },
]);
export const activityActorActions = [
  "list.activity",
  "get.activity",
  "stats.activities",
  "report.preferencechange",
] as const;
