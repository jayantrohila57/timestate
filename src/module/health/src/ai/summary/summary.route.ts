import { success, timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { HEALTH_COMPONENTS, HEALTH_PROCEDURES } from "../../health.constants.js";
import { summaryController } from "./summary.controller.js";
import { summaryOutputSchema, summaryProcedureInput } from "./summary.schema.js";

export const summaryRoute = publicProcedure
  .meta(
    restRoute("GET", "/health/ai/summary", "Health", {
      summary: "Summarize Ollama health",
      description:
        'Calls the Ollama model listing endpoint. Returns `data.component: "ai"` and a boolean `data.ok`. An unreachable dependency is reported as `data.ok: false` in a success envelope.',
      responseExamples: {
        reachable: {
          summary: "Dependency reachable",
          value: success({ ok: true, component: HEALTH_COMPONENTS.ai }),
        },
        unreachable: {
          summary: "Dependency unreachable",
          value: success({ ok: false, component: HEALTH_COMPONENTS.ai }),
        },
      },
    }),
  )
  .input(summaryProcedureInput.clientSchema)
  .output(timestateResponseSchema(summaryOutputSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: HEALTH_PROCEDURES.ai.summary },
      summaryProcedureInput,
      input,
      (req) => summaryController.check(context, req.body),
    ),
  );
