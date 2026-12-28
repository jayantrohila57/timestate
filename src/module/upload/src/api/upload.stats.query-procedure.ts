import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  uploadStatsData,
  uploadStatsFilter,
  uploadStatsInput,
} from "../schema/upload.stats.schema.js";
import { getUploadStats } from "../services/upload.stats.service.js";

export function uploadStatsProcedure() {
  return authenticatedProcedure
    .meta(restRoute("GET", "/library/stats/uploads", "Library · Stats", metricRouteDocs("uploads")))
    .input(uploadStatsInput.clientSchema)
    .output(timestateResponseSchema(uploadStatsData))
    .handler(({ context, input }) =>
      runEnvelope(context, { procedure: "library.stats.uploads" }, uploadStatsInput, input, (req) =>
        getUploadStats(context, uploadStatsFilter.parse(req.query)),
      ),
    );
}
