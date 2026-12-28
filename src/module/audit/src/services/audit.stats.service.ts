import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/audit.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readAuditStats } from "../repositories/audit.stats.repository.js";

export function getAuditStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "audits", input, readAuditStats);
}
