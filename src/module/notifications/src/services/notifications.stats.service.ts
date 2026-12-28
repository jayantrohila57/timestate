import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StatsFilter } from "../schema/notifications.stats.schema.js";

import { getDomainStats } from "@timestate/feature-metrics";

import { readNotificationStats } from "../repositories/notifications.stats.repository.js";

export function getNotificationStats(ctx: TimestateRpcContext, input: StatsFilter) {
  return getDomainStats(ctx, "notifications", input, readNotificationStats);
}
