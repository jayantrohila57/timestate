import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { fileStatsData, fileStatsFilter, fileStatsInput } from "../schema/file.stats.schema.js";
import { getFileStats } from "../services/file.stats.service.js";

export function fileStatsProcedure() {
  return authenticatedProcedure
    .meta(restRoute("GET", "/library/stats/files", "Library · Stats", metricRouteDocs("files")))
    .input(fileStatsInput.clientSchema)
    .output(timestateResponseSchema(fileStatsData))
    .handler(({ context, input }) =>
      runEnvelope(context, { procedure: "library.stats.files" }, fileStatsInput, input, (req) =>
        getFileStats(context, fileStatsFilter.parse(req.query)),
      ),
    );
}
