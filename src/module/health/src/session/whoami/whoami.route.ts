import { timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, runEnvelope } from "@timestate/packages-rpc";
import { whoamiDataSchema, whoamiProcedureInput } from "./whoami.schema.js";

export const whoamiRoute = publicProcedure
  .input(whoamiProcedureInput.clientSchema)
  .output(timestateResponseSchema(whoamiDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: "health.session.whoami" },
      whoamiProcedureInput,
      input,
      () => {
        const user = context.user;
        return Promise.resolve({
          authenticated: user !== null,
          userId: user?.id ?? null,
          roles: user ? [...user.roles] : [],
        });
      },
    ),
  );
