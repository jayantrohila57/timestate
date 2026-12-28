import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { auditStatsData, auditStatsFilter, auditStatsInput } from "../schema/audit.stats.schema.js";
import { getAuditStats } from "../services/audit.stats.service.js";

export function auditStatsProcedure() {
  return authenticatedProcedure
    .meta(restRoute("GET", "/stats/audits", "Stats", metricRouteDocs("audits")))
    .input(auditStatsInput.clientSchema)
    .output(timestateResponseSchema(auditStatsData))
    .handler(({ context, input }) =>
      runEnvelope(context, { procedure: "stats.audits" }, auditStatsInput, input, (req) =>
        getAuditStats(context, auditStatsFilter.parse(req.query)),
      ),
    );
}
