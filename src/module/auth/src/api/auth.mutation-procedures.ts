import type { createAuthService } from "../services/auth.service.js";

import { error, failed, success } from "@timestate/packages-errors";
import { publicProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  emptyInput,
  magicLinkInput,
  mutationOutput,
  signInInput,
  signUpInput,
  socialSignInInput,
  socialSignInOutput,
} from "../schema/auth.schema.js";
import { trackAuth } from "./auth.route-support.js";

export function authMutationProcedures(
  { mutate, magic, social }: ReturnType<typeof createAuthService>,
  providers = { google: false, github: false, magicLink: false },
) {
  return {
    requestMagicLink: publicProcedure
      .meta(
        restRoute("POST", "/auth/magic-link", "Auth", {
          summary: "Request a single-use sign-in email",
          description:
            "Send a sign-in or registration link to an email address. No session is issued before verification.",
          responseExamples: {
            success: { summary: "Request accepted", value: success(null) },
            unavailable: {
              summary: "Email delivery unavailable",
              value: error("Authentication service unavailable", { code: "AUTH_UNAVAILABLE" }),
            },
          },
        }),
      )
      .input(magicLinkInput.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope<typeof magicLinkInput, null>(
          context,
          { procedure: "auth.requestMagicLink" },
          magicLinkInput,
          input,
          (request) =>
            trackAuth(context, "signin.auth", () => {
              if (!providers.magicLink)
                return Promise.resolve(
                  error("Email sign-in is unavailable in this environment", {
                    code: "AUTH_UNAVAILABLE",
                  }),
                );
              return magic(request.body, request.headers, context.resHeaders, context.clientIp);
            }),
        ),
      ),
    startSocialSignIn: publicProcedure
      .meta(
        restRoute("POST", "/auth/social-sign-in", "Auth", {
          summary: "Start Google or GitHub OAuth sign-in",
          description:
            "Returns the provider-owned authorization URL and sets HTTP-only OAuth state cookies.",
          responseExamples: {
            success: {
              summary: "Authorization started",
              value: success({ url: "https://accounts.google.com/o/oauth2/v2/auth" }),
            },
            unavailable: {
              summary: "Provider unavailable",
              value: error("Authentication service unavailable", { code: "AUTH_UNAVAILABLE" }),
            },
          },
        }),
      )
      .input(socialSignInInput.clientSchema)
      .output(socialSignInOutput)
      .handler(({ context, input }) =>
        runEnvelope<typeof socialSignInInput, { url: string }>(
          context,
          { procedure: "auth.startSocialSignIn" },
          socialSignInInput,
          input,
          (request) =>
            trackAuth(context, "signin.auth", () =>
              providers[request.body.provider]
                ? social(request.body, request.headers, context.resHeaders, context.clientIp)
                : Promise.resolve(
                    error("Sign-in provider unavailable", { code: "AUTH_UNAVAILABLE" }),
                  ),
            ),
        ),
      ),
    signUp: publicProcedure
      .meta(
        restRoute("POST", "/auth/sign-up", "Auth", {
          summary: "Legacy password registration (disabled outside tests)",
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
          summary: "Legacy password sign-in (disabled outside tests)",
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
