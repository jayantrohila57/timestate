import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { UsersFilter } from "../schema/user.schema.js";

import {
  adminAuthorized,
  adminMutation,
  managementRepository as repo,
} from "@timestate/feature-auth/management";
import { forbiddenResponse } from "@timestate/feature-permissions";
import { failed, success } from "@timestate/packages-errors";

import { userRepository } from "../repositories/user.repository.js";

const missing = () => failed("User not found", { code: "NOT_FOUND" });
const blocked = (reason: string) => failed(reason, { code: "VALIDATION_FAILED" });
const self = (ctx: TimestateRpcContext, id: string) => ctx.user?.id === id;
export const userService = {
  async listUsers(ctx: TimestateRpcContext, filter: UsersFilter) {
    if (!(await adminAuthorized(ctx, "list.user"))) return forbiddenResponse(ctx);
    return success(await userRepository.list(ctx.database.db, filter));
  },
  async getUser(ctx: TimestateRpcContext, id: string) {
    if (!(await adminAuthorized(ctx, "get.user"))) return forbiddenResponse(ctx);
    const user = await repo.find(ctx.database.db, id);
    return user ? success(user) : missing();
  },
  async suspend(ctx: TimestateRpcContext, id: string, reason: string | undefined) {
    return adminMutation(ctx, "suspend.user", id, async (tx, before) => {
      if (self(ctx, id)) return { response: blocked("Administrators cannot suspend themselves") };
      if (before.suspended) return { response: success(before) };
      if (before.roles.includes("admin") && (await repo.activeAdminsBesides(tx, id)) === 0)
        return { response: blocked("Cannot suspend the last active administrator") };
      await userRepository.updateSuspension(tx, id, true, reason ?? null);
      const revoked = await repo.revokeSessions(tx, id);
      const updated = await repo.find(tx, id);
      if (!updated) throw new Error("Suspension lost target");
      return { response: success(updated), event: "user.suspended", revoked };
    });
  },
  async unsuspend(ctx: TimestateRpcContext, id: string) {
    return adminMutation(ctx, "unsuspend.user", id, async (tx, before) => {
      if (!before.suspended) return { response: success(before) };
      await userRepository.updateSuspension(tx, id, false, null);
      const updated = await repo.find(tx, id);
      if (!updated) throw new Error("Unsuspend lost target");
      return { response: success(updated), event: "user.unsuspended" };
    });
  },
};
