import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { HEALTH_PROCEDURES } from "../../health.constants.js";
import { okController } from "./ok.controller.js";
import { okDataSchema, okProcedureInput } from "./ok.schema.js";

export const okRoute = publicProcedure
  .meta(
    restRoute("GET", "/health/ai/ok", "Health", {
      summary: "Check Ollama connectivity",
      description:
        "Calls the Ollama model listing endpoint. Returns `data.ok: true` when reachable. A failed check returns `status: failed` and `OLLAMA_PING_FAILED`.",
      responseExamples: {
        reachable: { summary: "Dependency reachable", value: success({ ok: true }) },
        unreachable: {
          summary: "Dependency unreachable",
          value: failed("ollama ping failed", { code: "OLLAMA_PING_FAILED" }),
        },
      },
    }),
  )
  .input(okProcedureInput.clientSchema)
  .output(timestateResponseSchema(okDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(context, { procedure: HEALTH_PROCEDURES.ai.ok }, okProcedureInput, input, (req) =>
      okController.check(context, req.body),
    ),
  );
