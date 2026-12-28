import { success, timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { HEALTH_COMPONENTS, HEALTH_PROCEDURES } from "../../health.constants.js";
import { summaryController } from "./summary.controller.js";
import { summaryOutputSchema, summaryProcedureInput } from "./summary.schema.js";

export const summaryRoute = publicProcedure
  .meta(
    restRoute("GET", "/health/db/summary", "Health", {
      summary: "Summarize PostgreSQL health",
      description:
        'Runs a lightweight SQL query. Returns `data.component: "db"` and a boolean `data.ok`. An unreachable dependency is reported as `data.ok: false` in a success envelope.',
      responseExamples: {
        reachable: {
          summary: "Dependency reachable",
          value: success({ ok: true, component: HEALTH_COMPONENTS.db }),
        },
        unreachable: {
          summary: "Dependency unreachable",
          value: success({ ok: false, component: HEALTH_COMPONENTS.db }),
        },
      },
    }),
  )
  .input(summaryProcedureInput.clientSchema)
  .output(timestateResponseSchema(summaryOutputSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: HEALTH_PROCEDURES.db.summary },
      summaryProcedureInput,
      input,
      (req) => summaryController.check(context, req.body),
    ),
  );
