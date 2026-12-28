import type { TimestateRpcContext } from "@timestate/packages-rpc";

import {
  type ActivityFilter,
  activityRepository as repo,
} from "@timestate/feature-audit/query-store";
import { forbiddenResponse } from "@timestate/feature-permissions";
import { failed, success } from "@timestate/packages-errors";

export const auditService = {
  async list(ctx: TimestateRpcContext, filter: ActivityFilter, _audit: boolean) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "list.audit")))
      return forbiddenResponse(ctx);
    return success(await repo.list(ctx.database.db, filter));
  },
  async get(ctx: TimestateRpcContext, id: string, _audit: boolean) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "get.audit")))
      return forbiddenResponse(ctx);
    const record = await repo.get(ctx.database.db, id);
    return record ? success(record) : failed("Record not found", { code: "NOT_FOUND" });
  },
};
