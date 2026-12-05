import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { HealthInput, HealthOutput } from "./health.schema.js";
import { healthService } from "./health.service.js";

export const healthController = {
  check(ctx: TimestateRpcContext, _input: HealthInput): Promise<HealthOutput> {
    return healthService.check(ctx);
  },
};
