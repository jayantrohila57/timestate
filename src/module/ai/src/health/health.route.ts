import { publicProcedure } from "@timestate/packages-rpc";
import { healthController } from "./health.controller.js";
import { healthInputSchema, healthOutputSchema } from "./health.schema.js";

export const healthRoute = publicProcedure
  .input(healthInputSchema)
  .output(healthOutputSchema)
  .handler(({ context, input }) => healthController.check(context, input));
