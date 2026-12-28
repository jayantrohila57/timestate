import type { TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { SummaryInput, SummaryOutput } from "./summary.schema.js";

import { summaryService } from "./summary.service.js";

export const summaryController = {
  check(ctx: TimestateRpcContext, input: SummaryInput): Promise<TimestateResponse<SummaryOutput>> {
    return summaryService.check(ctx, input);
  },
};
