import { describe, expect, it } from "vitest";

import { createActionRegistry, defineModuleActions } from "@timestate/feature-actions";

import {
  DuplicateRoleError,
  PermissionDeniedError,
  UnknownRegistryPermissionError,
} from "./permissions.errors.js";
import { createPermissionPolicy, defineRole } from "./permissions.policy.js";

const bankActions = defineModuleActions("bank", [
  {
    id: "create.bank",
    name: "Create Bank",
    description: "Create",
    resource: "bank",
    operation: "create",
    audit: true,
  },
  {
    id: "list.bank",
    name: "List Banks",
    description: "List",
    resource: "bank",
    operation: "list",
    audit: false,
  },
]);

const registry = createActionRegistry(bankActions);

describe("defineRole / createPermissionPolicy", () => {
  const policy = createPermissionPolicy({
    registry,
    roles: [defineRole("admin", ["create.bank", "list.bank"]), defineRole("viewer", ["list.bank"])],
  });

  it("grants permissions via roles", () => {
    const admin = { id: "u1", roles: ["admin"] as const };
    const viewer = { id: "u2", roles: ["viewer"] as const };

    expect(policy.can(admin, "create.bank")).toBe(true);
    expect(policy.can(viewer, "create.bank")).toBe(false);
    expect(policy.can(viewer, "list.bank")).toBe(true);
    expect(policy.can(null, "list.bank")).toBe(false);
  });

  it("lists capabilities as a deduped union", () => {
    const subject = { id: "u3", roles: ["admin", "viewer"] as const };
    expect([...policy.capabilities(subject)].sort()).toEqual(["create.bank", "list.bank"]);
  });

  it("assertCan throws when denied", () => {
    expect(() => policy.assertCan({ id: "x", roles: ["viewer"] }, "create.bank")).toThrow(
      PermissionDeniedError,
    );
  });

  it("rejects unknown permissions when registry is provided", () => {
    expect(() =>
      createPermissionPolicy({
        registry,
        roles: [defineRole("bad", ["delete.bank"])],
      }),
    ).toThrow(UnknownRegistryPermissionError);
  });

  it("rejects duplicate role ids", () => {
    expect(() =>
      createPermissionPolicy({
        roles: [defineRole("admin", ["list.bank"]), defineRole("admin", ["create.bank"])],
      }),
    ).toThrow(DuplicateRoleError);
  });
});
