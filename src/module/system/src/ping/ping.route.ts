import { publicProcedure } from "@timestate/packages-rpc";
import { pingController } from "./ping.controller.js";
import { pingInputSchema, pingOutputSchema } from "./ping.schema.js";

export const pingRoute = publicProcedure
  .input(pingInputSchema)
  .output(pingOutputSchema)
  .handler(({ input }) => pingController.pong(input));
