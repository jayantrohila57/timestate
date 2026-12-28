import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  notificationsStatsData,
  notificationsStatsFilter,
  notificationsStatsInput,
} from "../schema/notifications.stats.schema.js";
import { getNotificationStats } from "../services/notifications.stats.service.js";

export function notificationsStatsProcedure() {
  return authenticatedProcedure
    .meta(restRoute("GET", "/stats/notifications", "Stats", metricRouteDocs("notifications")))
    .input(notificationsStatsInput.clientSchema)
    .output(timestateResponseSchema(notificationsStatsData))
    .handler(({ context, input }) =>
      runEnvelope(
        context,
        { procedure: "stats.notifications" },
        notificationsStatsInput,
        input,
        (req) => getNotificationStats(context, notificationsStatsFilter.parse(req.query)),
      ),
    );
}
