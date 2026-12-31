import { describe, expect, it } from "vitest";

import { collectMcpAllowedProcedurePaths } from "@timestate/feature/actions";
import { feedAuditActions } from "@timestate/module/activity";

import { appActionRegistry, appPermissionPolicy } from "./actions.catalog.js";

describe("app action catalog", () => {
  it("classifies every actually audited registered action once", () => {
    const categorized = Object.values(feedAuditActions).flat();
    expect(new Set(categorized).size).toBe(categorized.length);
    expect([...categorized].sort()).toEqual(
      appActionRegistry
        .list()
        .filter((action) => action.audit)
        .map((action) => action.id)
        .sort(),
    );
  });
  it("merges platform, health, and infrastructure catalogs and validates role permissions", () => {
    expect(appActionRegistry.ids().sort()).toEqual(
      [
        "whoami.session",
        "ok.db",
        "summary.db",
        "ok.storage",
        "summary.storage",
        "create.folder",
        "get.metadata",
        "signup.auth",
        "signin.auth",
        "signin.session",
        "authorize.deviceauthorization",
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
        "signout.auth",
        "list.user",
        "get.user",
        "set.userroles",
        "suspend.user",
        "unsuspend.user",
        "list.usersessions",
        "revoke.usersession",
        "revoke.usersessions",
        "list.role",
        "get.role",

        "stats.files",
        "stats.folders",
        "stats.uploads",
        "stats.activities",
        "stats.notifications",
        "stats.auth",
        "stats.categories",
        "stats.tags",
        "stats.metadata",
        "stats.audits",

        "initiate.upload",
        "stage.upload",
        "complete.upload",
        "cancel.upload",
        "get.upload",
        "list.upload",
        "create.import",
        "get.import",
        "list.import",
        "start.import",
        "retry.importitem",
        "cancel.importitem",
        "cancel.import",
        "unlock.importitem",
        "search.metadata",
        "list.notification",
        "get.notificationpreference",
        "update.notificationpreference",
        "count.notification",
        "read.notification",
        "unread.notification",
        "readall.notification",
        "stream.notification",

        "list.activity",
        "report.preferencechange",
        "invoke.mcp",
        "get.activity",
        "list.audit",
        "get.audit",
        "list.category",
        "get.category",
        "set.category",
        "list.tag",
        "create.tag",
        "update.tag",
        "delete.tag",
        "get.filetags",
        "set.filetags",

        "inspect.metadata",
        "list.folder",
        "get.folder",
        "update.folder",
        "delete.folder",
        "upload.file",
        "list.file",
        "quota.file",
        "get.file",
        "update.file",
        "delete.file",
        "download.file",
      ].sort(),
    );
    expect(appActionRegistry.require("create.folder").audit).toBe(true);
    expect(appActionRegistry.require("list.folder").audit).toBe(false);

    const admin = { id: "admin-1", roles: ["admin"] as const };
    const viewer = { id: "viewer-1", roles: ["viewer"] as const };

    expect(appPermissionPolicy.can(admin, "create.folder")).toBe(true);
    expect(appPermissionPolicy.can(viewer, "create.folder")).toBe(false);
    expect(appPermissionPolicy.can(viewer, "list.folder")).toBe(true);
    expect(appPermissionPolicy.can(viewer, "upload.file")).toBe(false);
    expect(appPermissionPolicy.can(viewer, "download.file")).toBe(true);
    expect(appPermissionPolicy.can(viewer, "get.import")).toBe(true);
    expect(appPermissionPolicy.can(viewer, "search.metadata")).toBe(true);
    expect(appPermissionPolicy.can(viewer, "create.import")).toBe(false);
    expect(appPermissionPolicy.can(viewer, "start.import")).toBe(false);
    expect(appPermissionPolicy.can(viewer, "unlock.importitem")).toBe(false);
    expect(appPermissionPolicy.can({ id: "user-1", roles: ["user"] }, "upload.file")).toBe(true);
  });

  it("opts in applicable domain tools and excludes credential and AI operations", () => {
    const paths = collectMcpAllowedProcedurePaths(appActionRegistry);
    expect(paths.has("bank/list")).toBe(false);
    expect(paths.has("health/session/whoami")).toBe(true);
    expect(paths.size).toBe(62);
    expect(paths.has("auth/signIn")).toBe(false);
    expect(paths.has("health/ai/ok")).toBe(false);
  });
});
