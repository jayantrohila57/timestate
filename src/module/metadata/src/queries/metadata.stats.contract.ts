import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { metadataStatsData, metadataStatsInput } from "../schema/metadata.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const metadataStats = defineQueryProcedure(
  "stats",
  "library/stats/metadata",
  metadataStatsInput,
  metadataStatsData,
);
