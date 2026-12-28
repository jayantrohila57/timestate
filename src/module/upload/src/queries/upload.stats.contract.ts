import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { uploadStatsData, uploadStatsInput } from "../schema/upload.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const uploadStats = defineQueryProcedure(
  "stats",
  "library/stats/uploads",
  uploadStatsInput,
  uploadStatsData,
);
