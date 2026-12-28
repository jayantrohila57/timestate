import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/tag.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readTagStats } from "../repositories/tag.stats.repository.js";

export function getTagStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "tags", input, readTagStats);
}
