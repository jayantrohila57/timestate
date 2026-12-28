import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { SummaryInput, SummaryOutput } from "./summary.schema.js";

import { isOk, success, type TimestateResponse } from "@timestate/packages-errors";

import { HEALTH_COMPONENTS } from "../../health.constants.js";
import { healthSummaryData } from "../../health.utils.js";
import { dbRepository } from "../db.repository.js";

export const summaryService = {
  async check(
    ctx: TimestateRpcContext,
    _input: SummaryInput,
  ): Promise<TimestateResponse<SummaryOutput>> {
    const ping = await dbRepository.ping(ctx.database);
    return success(healthSummaryData(isOk(ping), HEALTH_COMPONENTS.db));
  },
};
