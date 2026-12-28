import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/auth.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readAuthStats } from "../repositories/auth.stats.repository.js";

export function getAuthStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "auth", input, readAuthStats);
}
