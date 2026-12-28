import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { authStatsData, authStatsFilter, authStatsInput } from "../schema/auth.stats.schema.js";
import { getAuthStats } from "../services/auth.stats.service.js";

export function authStatsProcedure() {
  return authenticatedProcedure
    .meta(restRoute("GET", "/stats/auth", "Stats", metricRouteDocs("auth")))
    .input(authStatsInput.clientSchema)
    .output(timestateResponseSchema(authStatsData))
    .handler(({ context, input }) =>
      runEnvelope(context, { procedure: "stats.auth" }, authStatsInput, input, (req) =>
        getAuthStats(context, authStatsFilter.parse(req.query)),
      ),
    );
}
