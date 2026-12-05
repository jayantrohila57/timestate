import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { storageRepository } from "../storage.repository.js";
import type { OkOutput } from "./ok.schema.js";

export const okService = {
  async check(ctx: TimestateRpcContext): Promise<OkOutput> {
    await storageRepository.ping(ctx.s3);
    return { ok: true };
  },
};
