import { isOk, success, type TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { HEALTH_COMPONENTS } from "../../health.constants.js";
import { healthSummaryData } from "../../health.utils.js";
import { storageRepository } from "../storage.repository.js";
import type { SummaryInput, SummaryOutput } from "./summary.schema.js";

export const summaryService = {
  async check(
    ctx: TimestateRpcContext,
    _input: SummaryInput,
  ): Promise<TimestateResponse<SummaryOutput>> {
    const ping = await storageRepository.ping(ctx.s3);
    return success(healthSummaryData(isOk(ping), HEALTH_COMPONENTS.storage));
  },
};
