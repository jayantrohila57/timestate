import { timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, runEnvelope } from "@timestate/packages-rpc";
import { summaryController } from "./summary.controller.js";
import { summaryOutputSchema, summaryProcedureInput } from "./summary.schema.js";

export const summaryRoute = publicProcedure
  .input(summaryProcedureInput.clientSchema)
  .output(timestateResponseSchema(summaryOutputSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: "health.storage.summary" },
      summaryProcedureInput,
      input,
      (req) => summaryController.check(context, req.body),
    ),
  );
