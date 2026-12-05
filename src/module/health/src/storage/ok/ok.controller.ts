import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { OkInput, OkOutput } from "./ok.schema.js";
import { okService } from "./ok.service.js";

export const okController = {
  check(ctx: TimestateRpcContext, _input: OkInput): Promise<OkOutput> {
    return okService.check(ctx);
  },
};
