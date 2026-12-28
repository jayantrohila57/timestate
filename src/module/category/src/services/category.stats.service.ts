import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/category.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readCategoryStats } from "../repositories/category.stats.repository.js";

export function getCategoryStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "categories", input, readCategoryStats);
}
