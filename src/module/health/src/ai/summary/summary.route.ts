import { publicProcedure } from "@timestate/packages-rpc";
import { summaryController } from "./summary.controller.js";
import { summaryInputSchema, summaryOutputSchema } from "./summary.schema.js";

export const summaryRoute = publicProcedure
  .input(summaryInputSchema)
  .output(summaryOutputSchema)
  .handler(({ context, input }) => summaryController.check(context, input));
