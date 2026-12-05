import { isOk, success, type TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { dbRepository } from "../db.repository.js";
import type { SummaryInput, SummaryOutput } from "./summary.schema.js";

export const summaryService = {
  async check(
    ctx: TimestateRpcContext,
    _input: SummaryInput,
  ): Promise<TimestateResponse<SummaryOutput>> {
    const ping = await dbRepository.ping(ctx.database);
    return success({ ok: isOk(ping), component: "db" });
  },
};
