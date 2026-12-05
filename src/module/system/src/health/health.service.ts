import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { healthRepository } from "./health.repository.js";
import type { HealthOutput } from "./health.schema.js";

export const healthService = {
  async check(ctx: TimestateRpcContext): Promise<HealthOutput> {
    await healthRepository.pingDatabase(ctx.database);
    await healthRepository.pingStorage(ctx.s3);
    return { ok: true as const };
  },
};
