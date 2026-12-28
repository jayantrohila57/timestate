import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  revokedRecord,
  sessionInputs,
  sessionParams,
  userParams,
} from "../schema/session.schema.js";
import { sessionService as service } from "../services/session.service.js";
import { docs } from "./session.route-support.js";

export function sessionMutationProcedures() {
  return {
    sessionRevoke: authenticatedProcedure
      .meta(
        restRoute(
          "DELETE",
          "/admin/users/{id}/sessions/{sessionId}",
          "Session",
          docs("Revoke user session", { userId: "user-example", revoked: 1 }),
        ),
      )
      .input(sessionInputs.sessionRevoke.clientSchema)
      .output(timestateResponseSchema(revokedRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "admin.sessionRevoke" },
          sessionInputs.sessionRevoke,
          input,
          (req) =>
            service.revokeSession(
              context,
              sessionParams.parse(req.params).id,
              sessionParams.parse(req.params).sessionId,
            ),
        ),
      ),
    sessionsRevoke: authenticatedProcedure
      .meta(
        restRoute(
          "DELETE",
          "/admin/users/{id}/sessions",
          "Session",
          docs("Revoke all user sessions", { userId: "user-example", revoked: 1 }),
        ),
      )
      .input(sessionInputs.sessionsRevoke.clientSchema)
      .output(timestateResponseSchema(revokedRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "admin.sessionsRevoke" },
          sessionInputs.sessionsRevoke,
          input,
          (req) => service.revokeSessions(context, userParams.parse(req.params).id),
        ),
      ),
  };
}
