import type { PermissionPolicy } from "@timestate/feature-permissions";
import { forbiddenResponse } from "@timestate/feature-permissions";
import type { TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { BankRecord, CreateBankInput } from "./create.schema.js";
import { createBankService } from "./create.service.js";

export function createBankController(policy: PermissionPolicy) {
  return {
    create(
      ctx: TimestateRpcContext,
      input: CreateBankInput,
    ): Promise<TimestateResponse<BankRecord>> {
      if (!policy.can(ctx.user, "create.bank")) {
        return Promise.resolve(forbiddenResponse(ctx));
      }
      return createBankService.create(ctx, input);
    },
  };
}
