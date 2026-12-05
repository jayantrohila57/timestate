import { timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, runEnvelope } from "@timestate/packages-rpc";
import { okController } from "./ok.controller.js";
import { okDataSchema, okProcedureInput } from "./ok.schema.js";

export const okRoute = publicProcedure
  .input(okProcedureInput.clientSchema)
  .output(timestateResponseSchema(okDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(context, { procedure: "health.storage.ok" }, okProcedureInput, input, (req) =>
      okController.check(context, req.body),
    ),
  );
