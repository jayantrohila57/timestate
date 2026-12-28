import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { fileStatsData, fileStatsInput } from "../schema/file.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const fileStats = defineQueryProcedure(
  "stats",
  "library/stats/files",
  fileStatsInput,
  fileStatsData,
);
