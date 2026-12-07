import {
  error,
  failed,
  rpcProcedureInput,
  success,
  type TimestateResponse,
  timestateResponseSchema,
} from "@timestate/packages-errors";
import { publicProcedure, restRoute, rpcBase, runEnvelope } from "@timestate/packages-rpc";
import { z } from "zod";
import type { TimestateAuth } from "../core/auth.server.js";
import { BETTER_AUTH_ROUTE_PREFIX } from "../schema/auth.constants.js";

const credentials = z
  .object({
    email: z
      .email()
      .meta({ description: "The account email address.", examples: ["user@example.com"] }),
    password: z.string().min(1).meta({
      format: "password",
      writeOnly: true,
      description: "The account password. Use your own credentials when testing.",
    }),
  })
  .strict();
const signUpInput = rpcProcedureInput({
  body: credentials.extend({
    name: z
      .string()
      .trim()
      .min(1)
      .meta({ description: "The display name for the new account.", examples: ["Example User"] }),
  }),
});
const signInInput = rpcProcedureInput({ body: credentials });
const emptyInput = rpcProcedureInput({ body: z.strictObject({}) });
const mutationOutput = timestateResponseSchema(z.null());
const sessionOutput = timestateResponseSchema(
  z.object({ id: z.string(), roles: z.array(z.string()) }).nullable(),
);

const forwardedHeaders = [
  "cookie",
  "origin",
  "referer",
  "sec-fetch-dest",
  "sec-fetch-mode",
  "sec-fetch-site",
  "user-agent",
];

export type CreateAuthRpcRouterOptions = {
  /** SPA origins allowed on auth mutations (must match Better Auth `trustedOrigins`). */
  readonly clientOrigins?: readonly string[];
};

export function createAuthRpcRouter(
  auth: TimestateAuth,
  baseUrl: string,
  options: CreateAuthRpcRouterOptions = {},
) {
  const authOrigin = new URL(baseUrl).origin;
  const allowedOrigins = new Set<string>([
    authOrigin,
    ...(options.clientOrigins ?? []).map((origin) => new URL(origin).origin),
  ]);

  async function mutate(
    path: "sign-up/email" | "sign-in/email" | "sign-out",
    requestHeaders: Readonly<Record<string, string>>,
    responseHeaders: Headers | undefined,
    body: object,
    clientIp: string | undefined,
  ): Promise<TimestateResponse<null>> {
    if (responseHeaders === undefined) {
      return error("Authentication requires an HTTP response", { code: "AUTH_TRANSPORT_REQUIRED" });
    }

    responseHeaders.set("cache-control", "no-store");
    const headers = new Headers({ "content-type": "application/json" });
    for (const name of forwardedHeaders) {
      const value = requestHeaders[name];
      if (value !== undefined) {
        headers.set(name, value);
      }
    }

    const origin = headers.get("origin");
    if (origin !== null && !allowedOrigins.has(origin)) {
      return failed("Authentication request rejected", { code: "AUTH_REJECTED" });
    }
    if (clientIp !== undefined) {
      headers.set("x-forwarded-for", clientIp);
    }

    const response = await auth.handler(
      new Request(new URL(`${BETTER_AUTH_ROUTE_PREFIX}/${path}`, baseUrl), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      }),
    );

    for (const cookie of response.headers.getSetCookie()) {
      responseHeaders.append("set-cookie", cookie);
    }

    if (response.ok) {
      return success(null);
    }
    if (response.status === 429) {
      const retryAfter = response.headers.get("retry-after");
      if (retryAfter !== null) {
        responseHeaders.set("retry-after", retryAfter);
      }
      return failed("Too many authentication attempts", { code: "RATE_LIMITED" });
    }
    if (response.status >= 500) {
      return error("Authentication service unavailable", { code: "AUTH_UNAVAILABLE" });
    }
    return failed("Authentication request rejected", { code: "AUTH_REJECTED" });
  }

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
            mutate(
              "sign-up/email",
              request.headers,
              context.resHeaders,
              request.body,
              context.clientIp,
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
            mutate(
              "sign-in/email",
              request.headers,
              context.resHeaders,
              request.body,
              context.clientIp,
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
            mutate("sign-out", request.headers, context.resHeaders, request.body, context.clientIp),
        ),
      ),
  });
}
