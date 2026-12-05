import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { SummaryInput, SummaryOutput } from "./summary.schema.js";
import { summaryService } from "./summary.service.js";

export const summaryController = {
  check(ctx: TimestateRpcContext, _input: SummaryInput): Promise<SummaryOutput> {
    return summaryService.check(ctx);
  },
};
