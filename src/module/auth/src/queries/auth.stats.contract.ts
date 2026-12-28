import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { authStatsData, authStatsInput } from "../schema/auth.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const authStats = defineQueryProcedure("stats", "stats/auth", authStatsInput, authStatsData);
