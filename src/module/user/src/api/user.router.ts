import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import {
  adminUserRecord,
  adminUsersList,
  userInputs,
  userParams,
  usersFilter,
} from "../schema/user.schema.js";
import { userService as service } from "../services/user.service.js";

const sampleDate = "2026-01-01T00:00:00.000Z";
const userSample = {
  id: "user-example",
  name: "Example user",
  email: "user@example.invalid",
  emailVerified: false,
  roles: ["user"],
  suspended: false,
  suspensionReason: null,
  suspensionExpiresAt: null,
  activeSessions: 0,
  createdAt: sampleDate,
  updatedAt: sampleDate,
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
export function userAdminRoutes() {
  return {
    usersList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/admin/users",
          "User",
          docs("List users", { items: [userSample], total: 1, limit: 25, offset: 0 }),
        ),
      )
      .input(userInputs.usersList.clientSchema)
      .output(timestateResponseSchema(adminUsersList))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.usersList" }, userInputs.usersList, input, (req) =>
          service.listUsers(context, usersFilter.parse(req.query)),
        ),
      ),
    userGet: authenticatedProcedure
      .meta(restRoute("GET", "/admin/users/{id}", "User", docs("Get user", userSample)))
      .input(userInputs.userGet.clientSchema)
      .output(timestateResponseSchema(adminUserRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.userGet" }, userInputs.userGet, input, (req) =>
          service.getUser(context, userParams.parse(req.params).id),
        ),
      ),
    suspend: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/admin/users/{id}/suspend",
          "User",
          docs("Suspend user", { ...userSample, suspended: true }),
        ),
      )
      .input(userInputs.suspend.clientSchema)
      .output(timestateResponseSchema(adminUserRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.suspend" }, userInputs.suspend, input, (req) =>
          service.suspend(context, userParams.parse(req.params).id, req.body.reason),
        ),
      ),
    unsuspend: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/admin/users/{id}/unsuspend",
          "User",
          docs("Unsuspend user", userSample),
        ),
      )
      .input(userInputs.unsuspend.clientSchema)
      .output(timestateResponseSchema(adminUserRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.unsuspend" }, userInputs.unsuspend, input, (req) =>
          service.unsuspend(context, userParams.parse(req.params).id),
        ),
      ),
  };
}
