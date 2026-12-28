import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  metadataStatsData,
  metadataStatsFilter,
  metadataStatsInput,
} from "../schema/metadata.stats.schema.js";
import { getMetadataStats } from "../services/metadata.stats.service.js";

export function metadataStatsProcedure() {
  return authenticatedProcedure
    .meta(
      restRoute("GET", "/library/stats/metadata", "Library · Stats", metricRouteDocs("metadata")),
    )
    .input(metadataStatsInput.clientSchema)
    .output(timestateResponseSchema(metadataStatsData))
    .handler(({ context, input }) =>
      runEnvelope(
        context,
        { procedure: "library.stats.metadata" },
        metadataStatsInput,
        input,
        (req) => getMetadataStats(context, metadataStatsFilter.parse(req.query)),
      ),
    );
}
