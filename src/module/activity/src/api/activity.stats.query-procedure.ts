import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  activityStatsData,
  activityStatsFilter,
  activityStatsInput,
} from "../schema/activity.stats.schema.js";
import { getActivityStats } from "../services/activity.stats.service.js";

export function activityStatsProcedure() {
  return authenticatedProcedure
    .meta(restRoute("GET", "/stats/activities", "Stats", metricRouteDocs("activities")))
    .input(activityStatsInput.clientSchema)
    .output(timestateResponseSchema(activityStatsData))
    .handler(({ context, input }) =>
      runEnvelope(context, { procedure: "stats.activities" }, activityStatsInput, input, (req) =>
        getActivityStats(context, activityStatsFilter.parse(req.query)),
      ),
    );
}
