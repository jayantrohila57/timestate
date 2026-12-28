import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { auditStatsData, auditStatsInput } from "../schema/audit.stats.schema.js";

// Keep the stable cross-domain metrics cache namespace for existing mutation invalidation.
export const auditStats = defineQueryProcedure(
  "stats",
  "stats/audits",
  auditStatsInput,
  auditStatsData,
);
