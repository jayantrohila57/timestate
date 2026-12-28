import { success, timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { HEALTH_COMPONENTS, HEALTH_PROCEDURES } from "../../health.constants.js";
import { summaryController } from "./summary.controller.js";
import { summaryOutputSchema, summaryProcedureInput } from "./summary.schema.js";

export const summaryRoute = publicProcedure
  .meta(
    restRoute("GET", "/health/storage/summary", "Health", {
      summary: "Summarize object storage health",
      description:
        'Lists buckets with the configured S3-compatible client. Returns `data.component: "storage"` and a boolean `data.ok`. An unreachable dependency is reported as `data.ok: false` in a success envelope.',
      responseExamples: {
        reachable: {
          summary: "Dependency reachable",
          value: success({ ok: true, component: HEALTH_COMPONENTS.storage }),
        },
        unreachable: {
          summary: "Dependency unreachable",
          value: success({ ok: false, component: HEALTH_COMPONENTS.storage }),
        },
      },
    }),
  )
  .input(summaryProcedureInput.clientSchema)
  .output(timestateResponseSchema(summaryOutputSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: HEALTH_PROCEDURES.storage.summary },
      summaryProcedureInput,
      input,
      (req) => summaryController.check(context, req.body),
    ),
  );
