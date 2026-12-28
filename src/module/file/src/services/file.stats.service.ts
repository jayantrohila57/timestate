import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/file.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readFileStats } from "../repositories/file.stats.repository.js";

export function getFileStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "files", input, readFileStats);
}
