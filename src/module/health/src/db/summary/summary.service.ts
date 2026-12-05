import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { dbRepository } from "../db.repository.js";
import type { SummaryOutput } from "./summary.schema.js";

export const summaryService = {
  async check(ctx: TimestateRpcContext): Promise<SummaryOutput> {
    await dbRepository.ping(ctx.database);
    return { ok: true, component: "db" };
  },
};
