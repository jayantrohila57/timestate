import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  folderStatsData,
  folderStatsFilter,
  folderStatsInput,
} from "../schema/folder.stats.schema.js";
import { getFolderStats } from "../services/folder.stats.service.js";

export function folderStatsProcedure() {
  return authenticatedProcedure
    .meta(restRoute("GET", "/library/stats/folders", "Library · Stats", metricRouteDocs("folders")))
    .input(folderStatsInput.clientSchema)
    .output(timestateResponseSchema(folderStatsData))
    .handler(({ context, input }) =>
      runEnvelope(context, { procedure: "library.stats.folders" }, folderStatsInput, input, (req) =>
        getFolderStats(context, folderStatsFilter.parse(req.query)),
      ),
    );
}
