import type { TimestateAuth } from "@timestate/feature-auth";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { createAuthService } from "../services/auth.service.js";

import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  personalBrowserAccess,
  personalInputs,
  personalProfile,
  personalSessions,
} from "../schema/auth.personal.schema.js";
import { mutationOutput } from "../schema/auth.schema.js";
import { createPersonalService } from "../services/auth.personal.service.js";
import { trackAuth } from "./auth.route-support.js";

function allowed(context: TimestateRpcContext, action: string) {
  return context.user !== null && context.permissionPolicy.can(context.user, action);
}

function docs(summary: string, data: unknown) {
  return {
    summary,
    description: `${summary} for the authenticated account only.`,
    responseExamples: {
      success: { summary: "Success", value: success(data) },
      unauthorized: {
        summary: "Authentication required",
        value: failed("Authentication required", { code: "UNAUTHORIZED" }),
      },
    },
  };
}
export function personalProcedures(
  auth: TimestateAuth,
  mutate: ReturnType<typeof createAuthService>["mutate"],
) {
  const service = createPersonalService(auth);
  return {
    profile: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/auth/profile",
          "Auth",
          docs("Read own profile", {
            id: "example",
            name: "Example",
            email: "user@example.com",
            emailVerified: false,
            createdAt: "2026-01-01T00:00:00.000Z",
          }),
        ),
      )
      .input(personalInputs.read.clientSchema)
      .output(timestateResponseSchema(personalProfile))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.profile" },
          personalInputs.read,
          input,
          (request) => {
            context.resHeaders?.set("cache-control", "no-store");
            return allowed(context, "get.profile")
              ? service.profile(request.headers)
              : Promise.resolve(failed("Access denied", { code: "FORBIDDEN" }));
          },
        ),
      ),
    updateProfile: authenticatedProcedure
      .meta(restRoute("PATCH", "/auth/profile", "Auth", docs("Update own display name", null)))
      .input(personalInputs.update.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.updateProfile" },
          personalInputs.update,
          input,
          (request) =>
            trackAuth(context, "update.profile", () =>
              !allowed(context, "update.profile")
                ? Promise.resolve(failed("Access denied", { code: "FORBIDDEN" }))
                : mutate(
                    "update-user",
                    request.headers,
                    context.resHeaders,
                    request.body,
                    context.clientIp,
                  ),
            ),
        ),
      ),
    personalSessions: authenticatedProcedure
      .meta(
        restRoute("GET", "/auth/sessions", "Auth", docs("List own sessions without tokens", [])),
      )
      .input(personalInputs.read.clientSchema)
      .output(timestateResponseSchema(personalSessions))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.personalSessions" },
          personalInputs.read,
          input,
          (request) => {
            context.resHeaders?.set("cache-control", "no-store");
            return allowed(context, "list.ownsessions")
              ? service.sessions(request.headers)
              : Promise.resolve(failed("Access denied", { code: "FORBIDDEN" }));
          },
        ),
      ),
    browserAccess: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/auth/browser-access",
          "Auth",
          docs("Read own browser access summary", {
            sessionCount: 1,
            otherSessionCount: 0,
            physicalDeviceRegistrationAvailable: false,
          }),
        ),
      )
      .input(personalInputs.read.clientSchema)
      .output(timestateResponseSchema(personalBrowserAccess))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.browserAccess" },
          personalInputs.read,
          input,
          (request) => {
            context.resHeaders?.set("cache-control", "no-store");
            return allowed(context, "list.ownsessions")
              ? service.browserAccess(request.headers)
              : Promise.resolve(failed("Access denied", { code: "FORBIDDEN" }));
          },
        ),
      ),
    revokePersonalSession: authenticatedProcedure
      .meta(
        restRoute("DELETE", "/auth/sessions/{id}", "Auth", docs("Revoke own other session", null)),
      )
      .input(personalInputs.revoke.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.revokePersonalSession" },
          personalInputs.revoke,
          input,
          (request) =>
            trackAuth(context, "revoke.ownsession", () =>
              !allowed(context, "revoke.ownsession")
                ? Promise.resolve(failed("Access denied", { code: "FORBIDDEN" }))
                : service.revoke(request.headers, String(request.params.id), (token) =>
                    mutate(
                      "revoke-session",
                      request.headers,
                      context.resHeaders,
                      { token },
                      context.clientIp,
                    ),
                  ),
            ),
        ),
      ),
    changePassword: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/auth/change-password",
          "Auth",
          docs("Change own password and revoke other sessions", null),
        ),
      )
      .input(personalInputs.changePassword.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.changePassword" },
          personalInputs.changePassword,
          input,
          (request) =>
            trackAuth(context, "change.password", () =>
              !allowed(context, "change.password")
                ? Promise.resolve(failed("Access denied", { code: "FORBIDDEN" }))
                : mutate(
                    "change-password",
                    request.headers,
                    context.resHeaders,
                    { ...request.body, revokeOtherSessions: true },
                    context.clientIp,
                  ),
            ),
        ),
      ),
    revokeOtherSessions: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/auth/sessions/revoke-others",
          "Auth",
          docs("Revoke all own other sessions", null),
        ),
      )
      .input(personalInputs.revokeOthers.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.revokeOtherSessions" },
          personalInputs.revokeOthers,
          input,
          (request) =>
            trackAuth(context, "revoke.ownsessions", () =>
              !allowed(context, "revoke.ownsessions")
                ? Promise.resolve(failed("Access denied", { code: "FORBIDDEN" }))
                : mutate(
                    "revoke-other-sessions",
                    request.headers,
                    context.resHeaders,
                    {},
                    context.clientIp,
                  ),
            ),
        ),
      ),
  };
}
