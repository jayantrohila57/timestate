import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  adminSessionsList,
  sessionInputs,
  sessionsFilter,
  userParams,
} from "../schema/session.schema.js";
import { sessionService as service } from "../services/session.service.js";
import { docs, sessionSample } from "./session.route-support.js";

export function sessionQueryProcedures() {
  return {
    sessionsList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/admin/users/{id}/sessions",
          "Session",
          docs("List user sessions", { items: [sessionSample], total: 1, limit: 25, offset: 0 }),
        ),
      )
      .input(sessionInputs.sessionsList.clientSchema)
      .output(timestateResponseSchema(adminSessionsList))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "admin.sessionsList" },
          sessionInputs.sessionsList,
          input,
          (req) =>
            service.listSessions(
              context,
              userParams.parse(req.params).id,
              sessionsFilter.parse(req.query),
            ),
        ),
      ),
  };
}
