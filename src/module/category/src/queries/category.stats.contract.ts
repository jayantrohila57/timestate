import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { categoryStatsData, categoryStatsInput } from "../schema/category.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const categoryStats = defineQueryProcedure(
  "stats",
  "library/stats/categories",
  categoryStatsInput,
  categoryStatsData,
);
