import { mcp } from "@orpc/mcp";

import { success, timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { HEALTH_PROCEDURES } from "../../health.constants.js";
import { whoamiDataSchema, whoamiProcedureInput } from "./whoami.schema.js";

export const whoamiRoute = publicProcedure
  .meta(
    restRoute("GET", "/health/session/whoami", "Health", {
      summary: "Check the caller’s session identity",
      description:
        "Useful for testing cookie forwarding. Returns the current user ID and roles when authenticated. For anonymous calls, it returns `authenticated: false`, `userId: null`, and an empty roles list.",
      responseExamples: {
        authenticated: {
          summary: "Authenticated caller",
          value: success({ authenticated: true, userId: "example-user-id", roles: ["user"] }),
        },
        anonymous: {
          summary: "Anonymous caller",
          value: success({ authenticated: false, userId: null, roles: [] }),
        },
      },
    }),
  )
  .meta(
    mcp.tool({
      name: "session_whoami",
      description: "Report whether the caller is authenticated (same session as RPC)",
      annotations: { readOnlyHint: true },
    }),
  )
  .input(whoamiProcedureInput.clientSchema)
  .output(timestateResponseSchema(whoamiDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: HEALTH_PROCEDURES.session.whoami },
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
