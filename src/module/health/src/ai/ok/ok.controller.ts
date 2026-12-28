import type { TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { OkData, OkInput } from "./ok.schema.js";

import { okService } from "./ok.service.js";

export const okController = {
  check(ctx: TimestateRpcContext, input: OkInput): Promise<TimestateResponse<OkData>> {
    return okService.check(ctx, input);
  },
};
