import { publicProcedure } from "@timestate/packages-rpc";
import { okController } from "./ok.controller.js";
import { okInputSchema, okOutputSchema } from "./ok.schema.js";

export const okRoute = publicProcedure
  .input(okInputSchema)
  .output(okOutputSchema)
  .handler(({ context, input }) => okController.check(context, input));
