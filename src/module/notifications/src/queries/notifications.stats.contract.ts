import { defineQueryProcedure } from "@timestate/feature-query-kit";

import {
  notificationsStatsData,
  notificationsStatsInput,
} from "../schema/notifications.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const notificationsStats = defineQueryProcedure(
  "stats",
  "stats/notifications",
  notificationsStatsInput,
  notificationsStatsData,
);
