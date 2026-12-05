import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { aiRepository } from "../ai.repository.js";
import type { OkOutput } from "./ok.schema.js";

export const okService = {
  async check(ctx: TimestateRpcContext): Promise<OkOutput> {
    await aiRepository.ping(ctx.ollama);
    return { ok: true };
  },
};
