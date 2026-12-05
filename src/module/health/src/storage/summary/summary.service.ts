import { isOk, success, type TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { storageRepository } from "../storage.repository.js";
import type { SummaryInput, SummaryOutput } from "./summary.schema.js";

export const summaryService = {
  async check(
    ctx: TimestateRpcContext,
    _input: SummaryInput,
  ): Promise<TimestateResponse<SummaryOutput>> {
    const ping = await storageRepository.ping(ctx.s3);
    return success({ ok: isOk(ping), component: "storage" });
  },
};
