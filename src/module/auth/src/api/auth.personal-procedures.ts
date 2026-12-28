import type { TimestateAuth } from "@timestate/feature-auth";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { createAuthService } from "../services/auth.service.js";

import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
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
  };
}
