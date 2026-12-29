import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { ActivityFilter } from "../schema/activity.schema.js";

import { forbiddenResponse } from "@timestate/feature-permissions";
import { failed, success } from "@timestate/packages-errors";

import { activityRepository as repo } from "../repositories/activity.repository.js";
import { activityGroupActionIds } from "../schema/activity.groups.js";

export const activityService = {
  async list(ctx: TimestateRpcContext, filter: ActivityFilter, _audit: boolean) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "list.activity")))
      return forbiddenResponse(ctx);
    return success(
      await repo.list(
        ctx.database.db,
        filter,
        ctx.user.id,
        filter.group ? activityGroupActionIds(filter.group) : undefined,
      ),
    );
  },
  async get(ctx: TimestateRpcContext, id: string, _audit: boolean) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "get.activity")))
      return forbiddenResponse(ctx);
    const record = await repo.get(ctx.database.db, id, ctx.user.id);
    return record ? success(record) : failed("Record not found", { code: "NOT_FOUND" });
  },
};
