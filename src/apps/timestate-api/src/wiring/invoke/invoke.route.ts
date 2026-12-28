import { timestateResponseSchema } from "@timestate/packages/errors";
import { publicProcedure, runEnvelope } from "@timestate/packages/rpc";

import { invokeDataSchema, invokeProcedureInput } from "./invoke.schema.js";
import { invokeFixtureAction } from "./invoke.service.js";

/** Phase-local harness only — not mounted on production `appRouter`. */
export const invokeRoute = publicProcedure
  .input(invokeProcedureInput.clientSchema)
  .output(timestateResponseSchema(invokeDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: "wiring.fixture.invoke" },
      invokeProcedureInput,
      input,
      (req) => invokeFixtureAction(context, req.body),
    ),
  );
