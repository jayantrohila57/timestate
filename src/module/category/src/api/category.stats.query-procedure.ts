import { metricRouteDocs } from "@timestate/feature-metrics";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  categoryStatsData,
  categoryStatsFilter,
  categoryStatsInput,
} from "../schema/category.stats.schema.js";
import { getCategoryStats } from "../services/category.stats.service.js";

export function categoryStatsProcedure() {
  return authenticatedProcedure
    .meta(
      restRoute(
        "GET",
        "/library/stats/categories",
        "Library · Stats",
        metricRouteDocs("categories"),
      ),
    )
    .input(categoryStatsInput.clientSchema)
    .output(timestateResponseSchema(categoryStatsData))
    .handler(({ context, input }) =>
      runEnvelope(
        context,
        { procedure: "library.stats.categories" },
        categoryStatsInput,
        input,
        (req) => getCategoryStats(context, categoryStatsFilter.parse(req.query)),
      ),
    );
}
