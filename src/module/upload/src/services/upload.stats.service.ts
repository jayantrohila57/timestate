import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/upload.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readUploadStats } from "../repositories/upload.stats.repository.js";

export function getUploadStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "uploads", input, readUploadStats);
}
