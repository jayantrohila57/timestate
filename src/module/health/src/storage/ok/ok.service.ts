import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { OkData, OkInput } from "./ok.schema.js";

import { failed, isOk, success, type TimestateResponse } from "@timestate/packages-errors";

import { storageRepository } from "../storage.repository.js";

export const okService = {
  async check(ctx: TimestateRpcContext, _input: OkInput): Promise<TimestateResponse<OkData>> {
    const ping = await storageRepository.ping(ctx.objectStorage);
    if (!isOk(ping)) {
      return failed(ping.problem.message, { code: ping.problem.code });
    }
    return success({ ok: true });
  },
};
