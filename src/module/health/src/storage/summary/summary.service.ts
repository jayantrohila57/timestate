import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { storageRepository } from "../storage.repository.js";
import type { SummaryOutput } from "./summary.schema.js";

export const summaryService = {
  async check(ctx: TimestateRpcContext): Promise<SummaryOutput> {
    await storageRepository.ping(ctx.s3);
    return { ok: true, component: "storage" };
  },
};
