import type { TimestateRpcContext } from "@timestate/packages-rpc";

import {
  adminAuthorized,
  adminMutation,
  type ManagedRole,
  managedRole,
  managedRoles,
  managementRepository as repo,
} from "@timestate/feature-auth/management";
import { forbiddenResponse, type PermissionPolicy } from "@timestate/feature-permissions";
import { failed, success } from "@timestate/packages-errors";

import { roleRepository } from "../repositories/role.repository.js";
import { adminRoleRecord } from "../schema/role.schema.js";

const blocked = (reason: string) => failed(reason, { code: "VALIDATION_FAILED" });
const self = (ctx: TimestateRpcContext, id: string) => ctx.user?.id === id;
export function createRoleService(policy: PermissionPolicy) {
  function roleData(id: ManagedRole) {
    return adminRoleRecord.parse({
      id,
      permissions: [...policy.capabilities({ id: "role-definition", roles: [id] })].sort(),
    });
  }
  return {
    async setRoles(ctx: TimestateRpcContext, id: string, roles: ManagedRole[]) {
      return adminMutation(ctx, "set.userroles", id, async (tx, before) => {
        const sorted = [...roles].sort();
        if ([...before.roles].sort().join(",") === sorted.join(","))
          return { response: success(before) };
        if (self(ctx, id))
          return { response: blocked("Administrators cannot change their own roles") };
        if (
          before.roles.includes("admin") &&
          !before.suspended &&
          !roles.includes("admin") &&
          (await repo.activeAdminsBesides(tx, id)) === 0
        )
          return { response: blocked("Cannot remove the last active administrator") };
        await roleRepository.updateRoles(tx, id, sorted);
        const revoked = await repo.revokeSessions(tx, id);
        const updated = await repo.find(tx, id);
        if (!updated) throw new Error("Role update lost target");
        return { response: success(updated), event: "user.roleschanged", revoked };
      });
    },
    async listRoles(ctx: TimestateRpcContext) {
      if (!(await adminAuthorized(ctx, "list.role"))) return forbiddenResponse(ctx);
      return success({ items: managedRoles.map((role) => roleData(role)) });
    },
    async getRole(ctx: TimestateRpcContext, id: ManagedRole) {
      if (!(await adminAuthorized(ctx, "get.role"))) return forbiddenResponse(ctx);
      return success(roleData(managedRole.parse(id)));
    },
  };
}
