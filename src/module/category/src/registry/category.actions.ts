import { defineModuleActions } from "@timestate/feature-actions";

export const categoryActions = defineModuleActions("category", [
  {
    id: "list.category",
    name: "List categories",
    description: "List categories scoped to owner",
    resource: "category",
    operation: "list",
    audit: false,
    mcp: {
      enabled: true,
      name: "privateFiles_categoriesList",
      readOnly: true,
      rpcPath: ["privateFiles", "categoriesList"],
    },
  },
  {
    id: "get.category",
    name: "Get file category",
    description: "Get file category scoped to owner",
    resource: "category",
    operation: "get",
    audit: false,
    mcp: {
      enabled: true,
      name: "privateFiles_categoryGet",
      readOnly: true,
      rpcPath: ["privateFiles", "categoryGet"],
    },
  },
  {
    id: "set.category",
    name: "Set or clear file category",
    description: "Set or clear file category scoped to owner",
    resource: "category",
    operation: "set",
    audit: true,
    mcp: {
      enabled: true,
      name: "privateFiles_categorySet",
      readOnly: false,
      rpcPath: ["privateFiles", "categorySet"],
    },
  },
  {
    id: "stats.categories",
    name: "Categories stats",
    description: "Authenticated categories statistics",
    resource: "categories",
    operation: "stats",
    audit: false,
    mcp: {
      enabled: true,
      name: "stats_categories",
      readOnly: true,
      rpcPath: ["stats", "categories"],
    },
  },
]);
export const categoryReadActions = ["list.category", "get.category", "stats.categories"] as const;
