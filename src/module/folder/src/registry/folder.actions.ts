import { defineModuleActions } from "@timestate/feature-actions";

export const folderActions = defineModuleActions("folder", [
  {
    id: "create.folder",
    name: "Create folder",
    description: "Create a child folder under an authenticated owner’s system root",
    resource: "folder",
    operation: "create",
    audit: true,
    mcp: {
      enabled: true,
      name: "privateFiles_folderCreate",
      readOnly: false,
      rpcPath: ["privateFiles", "folderCreate"],
    },
  },
  {
    id: "list.folder",
    name: "List folders",
    description: "List folders scoped to authenticated owner",
    resource: "folder",
    operation: "list",
    audit: false,
    mcp: {
      enabled: true,
      name: "privateFiles_folderList",
      readOnly: true,
      rpcPath: ["privateFiles", "folderList"],
    },
  },
  {
    id: "get.folder",
    name: "Get folder",
    description: "Get folder scoped to authenticated owner",
    resource: "folder",
    operation: "get",
    audit: false,
    mcp: {
      enabled: true,
      name: "privateFiles_folderGet",
      readOnly: true,
      rpcPath: ["privateFiles", "folderGet"],
    },
  },
  {
    id: "update.folder",
    name: "Update folder",
    description: "Move an ordinary folder; folder names and system roots are protected",
    resource: "folder",
    operation: "update",
    audit: true,
    mcp: {
      enabled: true,
      name: "privateFiles_folderUpdate",
      readOnly: false,
      rpcPath: ["privateFiles", "folderUpdate"],
    },
  },
  {
    id: "delete.folder",
    name: "Delete folder",
    description: "Delete an empty ordinary folder; system roots are protected",
    resource: "folder",
    operation: "delete",
    audit: true,
    mcp: {
      enabled: true,
      name: "privateFiles_folderDelete",
      readOnly: false,
      rpcPath: ["privateFiles", "folderDelete"],
    },
  },
  {
    id: "stats.folders",
    name: "Folders stats",
    description: "Authenticated folders statistics",
    resource: "folders",
    operation: "stats",
    audit: false,
    mcp: { enabled: true, name: "stats_folders", readOnly: true, rpcPath: ["stats", "folders"] },
  },
]);
export const folderReadActions = ["list.folder", "get.folder", "stats.folders"] as const;
