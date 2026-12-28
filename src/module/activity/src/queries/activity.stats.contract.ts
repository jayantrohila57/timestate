import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { activityStatsData, activityStatsInput } from "../schema/activity.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const activityStats = defineQueryProcedure(
  "stats",
  "stats/activities",
  activityStatsInput,
  activityStatsData,
);
