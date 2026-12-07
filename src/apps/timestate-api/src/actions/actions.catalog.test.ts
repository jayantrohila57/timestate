import { collectMcpAllowedProcedurePaths } from "@timestate/feature/actions";
import { describe, expect, it } from "vitest";
import { appActionRegistry, appPermissionPolicy } from "./actions.catalog.js";

describe("app action catalog", () => {
  it("merges bank + health catalogs and validates role permissions", () => {
    expect(appActionRegistry.ids().sort()).toEqual(
      ["create.bank", "list.bank", "whoami.session"].sort(),
    );
    expect(appActionRegistry.require("create.bank").audit).toBe(true);
    expect(appActionRegistry.require("list.bank").audit).toBe(false);

    const admin = { id: "admin-1", roles: ["admin"] as const };
    const viewer = { id: "viewer-1", roles: ["viewer"] as const };

    expect(appPermissionPolicy.can(admin, "create.bank")).toBe(true);
    expect(appPermissionPolicy.can(viewer, "create.bank")).toBe(false);
    expect(appPermissionPolicy.can(viewer, "list.bank")).toBe(true);
  });

  it("opts bank list and health whoami into MCP", () => {
    const paths = collectMcpAllowedProcedurePaths(appActionRegistry);
    expect(paths.has("bank/list")).toBe(true);
    expect(appActionRegistry.require("list.bank").mcp?.name).toBe("list_banks");
    expect(paths.has("health/session/whoami")).toBe(true);
  });
});
