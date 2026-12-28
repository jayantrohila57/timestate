import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/activity.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readActivityStats } from "../repositories/activity.stats.repository.js";

export function getActivityStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "activities", input, readActivityStats);
}
