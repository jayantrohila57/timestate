import { z } from "zod";

export const activityGroup = z.enum([
  "account",
  "security",
  "preferences",
  "notifications",
  "workspace",
]);
export type ActivityGroup = z.infer<typeof activityGroup>;
export const activityGroups = [
  {
    id: "account",
    label: "groupAccount",
    actions: {
      "update.profile": "profileUpdated",
      "signin.auth": "signIn",
      "signin.session": "sessionCreated",
      "signout.auth": "signOut",
      "signup.auth": "signUp",
      "get.accountdetailsexport": "accountExport",
      "request.accountdeletion": "deletionRequested",
      "cancel.accountdeletion": "deletionCancelled",
    },
  },
  {
    id: "security",
    label: "groupSecurity",
    actions: {
      "link.connectedaccounts": "connectionStarted",
      "unlink.connectedaccounts": "connectionRemoved",
      "revoke.ownsession": "sessionRevoked",
      "revoke.ownsessions": "sessionsRevoked",
      "revoke.deviceauthorization": "mcpRevoked",
      "authorize.deviceauthorization": "mcpAuthorized",
      "change.password": "passwordChanged",
    },
  },
  {
    id: "preferences",
    label: "groupPreferences",
    actions: {
      "report.preferencechange": "browserPreference",
      "update.aipreference": "aiPreferenceUpdated",
      "update.notificationpreference": "notificationPreferences",
    },
  },
  {
    id: "notifications",
    label: "groupNotifications",
    actions: {
      "read.notification": "notificationRead",
      "unread.notification": "notificationUnread",
      "readall.notification": "notificationsRead",
    },
  },
  {
    id: "workspace",
    label: "groupWorkspace",
    actions: {
      "create.folder": "Create folder",
      "update.folder": "Update folder",
      "delete.folder": "Delete folder",
      "update.file": "Update file",
      "delete.file": "Delete file",
      "upload.file": "File upload",
      "initiate.upload": "Upload started",
      "stage.upload": "Upload stage",
      "complete.upload": "Upload completed",
      "cancel.upload": "Upload cancelled",
      "download.file": "File download",
      "create.import": "Import created",
      "start.import": "Import started",
      "cancel.import": "Import cancelled",
      "retry.importitem": "Import retry",
      "cancel.importitem": "Import item cancelled",
      "unlock.importitem": "Import item unlocked",
      "inspect.metadata": "Metadata inspection",
      "set.category": "Category assignment",
      "create.tag": "Tag created",
      "update.tag": "Tag updated",
      "delete.tag": "Tag deleted",
      "set.filetags": "File tags updated",
    },
  },
] as const;
export function activityGroupActionIds(groupId: ActivityGroup) {
  const group = activityGroups.find((entry) => entry.id === groupId);
  return group ? Object.keys(group.actions) : [];
}

export function activityFilterForSelection(selection?: string): {
  group?: ActivityGroup;
  actionId?: string;
} {
  if (!selection) return {};
  if (!selection.startsWith("group:")) return { actionId: selection };
  const group = activityGroup.safeParse(selection.slice(6));
  return group.success ? { group: group.data } : {};
}
