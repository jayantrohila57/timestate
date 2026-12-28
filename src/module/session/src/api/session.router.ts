import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import {
  adminSessionsList,
  revokedRecord,
  sessionInputs,
  sessionParams,
  sessionsFilter,
  userParams,
} from "../schema/session.schema.js";
import { sessionService as service } from "../services/session.service.js";

const sampleDate = "2026-01-01T00:00:00.000Z";
const sessionSample = {
  id: "session-example",
  userId: "user-example",
  createdAt: sampleDate,
  updatedAt: sampleDate,
  expiresAt: "2026-02-01T00:00:00.000Z",
  active: true,
};
function docs(summary: string, data: unknown) {
  return {
    summary,
    description:
      "Authenticated active administrator only. Sensitive credentials and raw session tokens are never exposed.",
    responseExamples: {
      success: { summary: "Success", value: success(data) },
      unauthenticated: {
        summary: "Session required",
        value: failed("Unauthorized", { code: "UNAUTHORIZED" }),
      },
      forbidden: {
        summary: "Admin permission required",
        value: failed("Forbidden", { code: "FORBIDDEN" }),
      },
      invalid: {
        summary: "Invalid operation or lockout protection",
        value: failed("Operation rejected", { code: "VALIDATION_FAILED" }),
      },
      notFound: {
        summary: "Target not found",
        value: failed("User not found", { code: "NOT_FOUND" }),
      },
    },
  };
}
export function sessionAdminRoutes() {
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
