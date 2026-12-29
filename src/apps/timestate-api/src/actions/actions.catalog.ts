import { createActionRegistry } from "@timestate/feature/actions";
import { createPermissionPolicy, defineRole } from "@timestate/feature/permissions";
import { activityActions, activityActorActions } from "@timestate/module/activity";
import { auditActions } from "@timestate/module/audit";
import { authActions } from "@timestate/module/auth";
import { categoryActions, categoryReadActions } from "@timestate/module/category";
import { fileActions, fileReadActions } from "@timestate/module/file";
import { folderActions, folderReadActions } from "@timestate/module/folder";
import { healthActions } from "@timestate/module/health";
import { metadataActions, metadataReadActions } from "@timestate/module/metadata";
import { notificationActions } from "@timestate/module/notifications";
import { roleActions } from "@timestate/module/role";
import { sessionActions } from "@timestate/module/session";
import { tagActions, tagReadActions } from "@timestate/module/tag";
import { uploadActions, uploadReadActions } from "@timestate/module/upload";
import { userActions } from "@timestate/module/user";

const authenticatedPlatformActions = [
  "session.auth",
  "get.profile",
  "get.aipreference",
  "update.aipreference",
  "get.aiusage",
  "update.profile",
  "list.ownsessions",
  "get.accountdetailsexport",
  "get.accountdeletion",
  "request.accountdeletion",
  "cancel.accountdeletion",
  "link.connectedaccounts",
  "unlink.connectedaccounts",
  "list.connectedaccounts",
  "list.deviceauthorizations",
  "revoke.deviceauthorization",
  "revoke.ownsession",
  "change.password",
  "revoke.ownsessions",
  "stats.auth",
  "ok.db",
  "summary.db",
  "ok.storage",
  "summary.storage",
] as const;
const notificationPermissions = notificationActions.actions.map((action) => action.id);
const privateFilesAllActions = [
  ...fileActions.actions.map((action) => action.id),
  ...folderActions.actions.map((action) => action.id),
  ...uploadActions.actions.map((action) => action.id),
  ...metadataActions.actions.map((action) => action.id),
  ...categoryActions.actions.map((action) => action.id),
  ...tagActions.actions.map((action) => action.id),
];
const privateFilesReadActions = [
  ...fileReadActions,
  ...folderReadActions,
  ...uploadReadActions,
  ...metadataReadActions,
  ...categoryReadActions,
  ...tagReadActions,
];
export const appActionRegistry = createActionRegistry(
  healthActions,
  fileActions,
  folderActions,
  uploadActions,
  metadataActions,
  categoryActions,
  tagActions,
  activityActions,
  auditActions,
  authActions,
  notificationActions,
  userActions,
  roleActions,
  sessionActions,
);

export const appPermissionPolicy = createPermissionPolicy({
  registry: appActionRegistry,
  roles: [
    defineRole("admin", [
      ...authenticatedPlatformActions,
      ...privateFilesAllActions,
      ...activityActions.actions.map((action) => action.id),
      ...auditActions.actions.map((action) => action.id),
      ...userActions.actions.map((action) => action.id),
      ...roleActions.actions.map((action) => action.id),
      ...sessionActions.actions.map((action) => action.id),
      ...notificationPermissions,
    ]),
    defineRole("viewer", [
      ...authenticatedPlatformActions,
      ...privateFilesReadActions,
      ...activityActorActions,
      ...notificationPermissions,
    ]),
    defineRole("user", [
      ...authenticatedPlatformActions,
      ...privateFilesAllActions,
      ...activityActorActions,
      ...notificationPermissions,
    ]),
  ],
});

export type AppPermissionId =
  | (typeof healthActions.actions)[number]["id"]
  | (typeof fileActions.actions)[number]["id"]
  | (typeof folderActions.actions)[number]["id"]
  | (typeof uploadActions.actions)[number]["id"]
  | (typeof metadataActions.actions)[number]["id"]
  | (typeof categoryActions.actions)[number]["id"]
  | (typeof tagActions.actions)[number]["id"]
  | (typeof activityActions.actions)[number]["id"]
  | (typeof auditActions.actions)[number]["id"]
  | (typeof authActions.actions)[number]["id"]
  | (typeof notificationActions.actions)[number]["id"]
  | (typeof userActions.actions)[number]["id"]
  | (typeof roleActions.actions)[number]["id"]
  | (typeof sessionActions.actions)[number]["id"];

export function createAppActionCatalog() {
  return {
    actionRegistry: appActionRegistry,
    permissionPolicy: appPermissionPolicy,
  };
}
