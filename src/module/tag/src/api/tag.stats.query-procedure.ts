import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { tagStatsData, tagStatsFilter, tagStatsInput } from "../schema/tag.stats.schema.js";
import { getTagStats } from "../services/tag.stats.service.js";

export function tagStatsProcedure() {
  return authenticatedProcedure
    .meta(restRoute("GET", "/library/stats/tags", "Library · Stats", metricRouteDocs("tags")))
    .input(tagStatsInput.clientSchema)
    .output(timestateResponseSchema(tagStatsData))
    .handler(({ context, input }) =>
      runEnvelope(context, { procedure: "library.stats.tags" }, tagStatsInput, input, (req) =>
        getTagStats(context, tagStatsFilter.parse(req.query)),
      ),
    );
}
