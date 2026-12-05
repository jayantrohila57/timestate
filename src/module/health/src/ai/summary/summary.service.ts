import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { aiRepository } from "../ai.repository.js";
import type { SummaryOutput } from "./summary.schema.js";

export const summaryService = {
  async check(ctx: TimestateRpcContext): Promise<SummaryOutput> {
    await aiRepository.ping(ctx.ollama);
    return { ok: true, component: "ai" };
  },
};
