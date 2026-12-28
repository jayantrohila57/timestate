import { success } from "@timestate/packages-errors";
import { publicProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { emptyInput, sessionOutput } from "../schema/auth.schema.js";

export function authQueryProcedures() {
  return {
    session: publicProcedure
      .meta(
        restRoute("GET", "/auth/session", "Auth", {
          summary: "Get the current session",
          description:
            "Send the session cookie issued during sign-in or sign-up. The response contains `data.id` and `data.roles` for a valid session, or `data: null` for an anonymous caller.",
          responseExamples: {
            authenticated: {
              summary: "Active session",
              value: success({ id: "example-user-id", roles: ["user"] }),
            },
            anonymous: { summary: "No active session", value: success(null) },
          },
        }),
      )
      .input(emptyInput.clientSchema)
      .output(sessionOutput)
      .handler(({ context, input }) => {
        context.resHeaders?.set("cache-control", "no-store");
        return runEnvelope(context, { procedure: "auth.session" }, emptyInput, input, async () =>
          context.user === null ? null : { id: context.user.id, roles: [...context.user.roles] },
        );
      }),
  };
}
