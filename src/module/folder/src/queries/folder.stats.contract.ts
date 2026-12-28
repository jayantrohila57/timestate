import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { folderStatsData, folderStatsInput } from "../schema/folder.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const folderStats = defineQueryProcedure(
  "stats",
  "library/stats/folders",
  folderStatsInput,
  folderStatsData,
);
