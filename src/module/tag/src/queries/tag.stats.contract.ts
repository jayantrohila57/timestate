import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { tagStatsData, tagStatsInput } from "../schema/tag.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const tagStats = defineQueryProcedure(
  "stats",
  "library/stats/tags",
  tagStatsInput,
  tagStatsData,
);
