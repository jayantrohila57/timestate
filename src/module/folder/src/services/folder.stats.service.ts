import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/folder.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readFolderStats } from "../repositories/folder.stats.repository.js";

export function getFolderStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "folders", input, readFolderStats);
}
