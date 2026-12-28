import type { createAuthService } from "../services/auth.service.js";

import { error, failed, success } from "@timestate/packages-errors";
import { publicProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { emptyInput, mutationOutput, signInInput, signUpInput } from "../schema/auth.schema.js";
import { trackAuth } from "./auth.route-support.js";

export function authMutationProcedures(mutate: ReturnType<typeof createAuthService>["mutate"]) {
  return {
    signUp: publicProcedure
      .meta(
        restRoute("POST", "/auth/sign-up", "Auth", {
          summary: "Create an account",
          successStatus: 201,
          description:
            "Send a display name, email address, and password as JSON. Successful registration issues an HTTP-only session cookie and returns `data: null`. Use a new email address.",
          responseExamples: {
            unavailable: {
              summary: "Authentication service unavailable",
              value: error("Authentication service unavailable", { code: "AUTH_UNAVAILABLE" }),
            },
            success: { summary: "Account created", value: success(null) },
            rejected: {
              summary: "Authentication rejected",
              value: failed("Authentication request rejected", { code: "AUTH_REJECTED" }),
            },
            rateLimited: {
              summary: "Too many attempts",
              value: failed("Too many authentication attempts", { code: "RATE_LIMITED" }),
            },
            validation: {
              summary: "Request validation failed",
              value: failed("body.email: Invalid email address", { code: "VALIDATION_FAILED" }),
            },
          },
        }),
      )
      .input(signUpInput.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope<typeof signUpInput, null>(
          context,
          { procedure: "auth.signUp" },
          signUpInput,
          input,
          (request) =>
            trackAuth(context, "signup.auth", () =>
              mutate(
                "sign-up/email",
                request.headers,
                context.resHeaders,
                request.body,
                context.clientIp,
              ),
            ),
        ),
      ),
    signIn: publicProcedure
      .meta(
        restRoute("POST", "/auth/sign-in", "Auth", {
          summary: "Sign in with email and password",
          description:
            "Send an existing email address and password as JSON. Success issues an HTTP-only session cookie and returns `data: null`. Rejected credentials return `AUTH_REJECTED`. Rate limits return `RATE_LIMITED`.",
          responseExamples: {
            unavailable: {
              summary: "Authentication service unavailable",
              value: error("Authentication service unavailable", { code: "AUTH_UNAVAILABLE" }),
            },
            success: { summary: "Signed in", value: success(null) },
            rejected: {
              summary: "Authentication rejected",
              value: failed("Authentication request rejected", { code: "AUTH_REJECTED" }),
            },
            rateLimited: {
              summary: "Too many attempts",
              value: failed("Too many authentication attempts", { code: "RATE_LIMITED" }),
            },
            validation: {
              summary: "Request validation failed",
              value: failed("body.email: Invalid email address", { code: "VALIDATION_FAILED" }),
            },
          },
        }),
      )
      .input(signInInput.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope<typeof signInInput, null>(
          context,
          { procedure: "auth.signIn" },
          signInInput,
          input,
          (request) =>
            trackAuth(context, "signin.auth", () =>
              mutate(
                "sign-in/email",
                request.headers,
                context.resHeaders,
                request.body,
                context.clientIp,
              ),
            ),
        ),
      ),
    signOut: publicProcedure
      .meta(
        restRoute("POST", "/auth/sign-out", "Auth", {
          summary: "Sign out of the current session",
          description:
            "Send the current session cookie. Success revokes that session, expires its cookies in the response, and returns `data: null`.",
          responseExamples: {
            rateLimited: {
              summary: "Too many attempts",
              value: failed("Too many authentication attempts", { code: "RATE_LIMITED" }),
            },
            unavailable: {
              summary: "Authentication service unavailable",
              value: error("Authentication service unavailable", { code: "AUTH_UNAVAILABLE" }),
            },
            success: { summary: "Signed out", value: success(null) },
            rejected: {
              summary: "Authentication rejected",
              value: failed("Authentication request rejected", { code: "AUTH_REJECTED" }),
            },
          },
        }),
      )
      .input(emptyInput.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope<typeof emptyInput, null>(
          context,
          { procedure: "auth.signOut" },
          emptyInput,
          input,
          (request) =>
            trackAuth(context, "signout.auth", () =>
              mutate(
                "sign-out",
                request.headers,
                context.resHeaders,
                request.body,
                context.clientIp,
              ),
            ),
        ),
      ),
  };
}
