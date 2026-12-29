import { defineModuleActions } from "@timestate/feature-actions";

export const metadataActions = defineModuleActions("metadata", [
  {
    id: "get.metadata",
    name: "Get metadata",
    description: "Read owner-scoped metadata",
    resource: "metadata",
    operation: "get",
    audit: false,
    mcp: {
      enabled: true,
      name: "privateFiles_metadataGet",
      readOnly: true,
      rpcPath: ["privateFiles", "metadataGet"],
    },
  },
  {
    id: "inspect.metadata",
    name: "Inspect metadata",
    description: "Run bounded owner-scoped metadata inspection",
    resource: "metadata",
    operation: "inspect",
    audit: true,
    mcp: {
      enabled: true,
      name: "privateFiles_metadataInspect",
      readOnly: false,
      rpcPath: ["privateFiles", "metadataInspect"],
    },
  },
  {
    id: "stats.metadata",
    name: "Metadata stats",
    description: "Authenticated metadata statistics",
    resource: "metadata",
    operation: "stats",
    audit: false,
    mcp: { enabled: true, name: "stats_metadata", readOnly: true, rpcPath: ["stats", "metadata"] },
  },
  {
    id: "search.metadata",
    name: "Search indexed documents",
    description: "Search private owner-scoped document text index",
    resource: "metadata",
    operation: "search",
    audit: false,
  },
]);
export const metadataReadActions = ["get.metadata", "stats.metadata", "search.metadata"] as const;
