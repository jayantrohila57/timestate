import type { PermissionPolicy } from "@timestate/feature-permissions";
import { forbiddenResponse } from "@timestate/feature-permissions";
import type { TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { ListBanksData, ListBanksInput } from "./list.schema.js";
import { listBanksService } from "./list.service.js";

export function listBanksController(policy: PermissionPolicy) {
  return {
    list(
      ctx: TimestateRpcContext,
      input: ListBanksInput,
    ): Promise<TimestateResponse<ListBanksData>> {
      if (!policy.can(ctx.user, "list.bank")) {
        return Promise.resolve(forbiddenResponse(ctx));
      }
      return listBanksService.list(ctx, input);
    },
  };
}
