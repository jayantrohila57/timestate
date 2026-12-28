import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/metadata.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readMetadataStats } from "../repositories/metadata.stats.repository.js";

export function getMetadataStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "metadata", input, readMetadataStats);
}
