import type { TimestateAuth } from "@timestate/feature-auth";
import { error, failed, success, type TimestateResponse } from "@timestate/packages-errors";
import {
  publicProcedure,
  restRoute,
  rpcBase,
  runEnvelope,
  type TimestateRpcContext,
} from "@timestate/packages-rpc";
import {
  emptyInput,
  mutationOutput,
  sessionOutput,
  signInInput,
  signUpInput,
} from "../schema/auth.schema.js";
import { type CreateAuthRpcRouterOptions, createAuthService } from "../services/auth.service.js";

async function trackAuth(
  ctx: TimestateRpcContext,
  actionId: string,
  mutate: () => Promise<TimestateResponse<null>>,
): Promise<TimestateResponse<null>> {
  const response = await mutate();
  try {
    if (ctx.actionRegistry.has(actionId))
      await ctx.auditRecorder.record({
        actionId,
        executionId: ctx.requestId,
        ...(ctx.user ? { actorId: ctx.user.id } : {}),
        targetType: "auth",
        metadata: {
          outcome: response.status,
          ...(response.error ? { code: response.error.code } : {}),
        },
      });
  } catch {
    ctx.logger.warn({ actionId, requestId: ctx.requestId }, "auth audit unavailable");
  }
  return response;
}
export function createAuthRpcRouter(
  auth: TimestateAuth,
  baseUrl: string,
  options: CreateAuthRpcRouterOptions = {},
) {
  const { mutate } = createAuthService(auth, baseUrl, options);
  return rpcBase.router({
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
  });
}
