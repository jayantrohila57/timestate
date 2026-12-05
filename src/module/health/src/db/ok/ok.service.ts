import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { dbRepository } from "../db.repository.js";
import type { OkOutput } from "./ok.schema.js";

export const okService = {
  async check(ctx: TimestateRpcContext): Promise<OkOutput> {
    await dbRepository.ping(ctx.database);
    return { ok: true };
  },
};
