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
]);
export const activityActorActions = ["list.activity", "get.activity", "stats.activities"] as const;
