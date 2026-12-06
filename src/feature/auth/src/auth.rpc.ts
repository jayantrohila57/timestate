import {
  error,
  failed,
  rpcProcedureInput,
  success,
  type TimestateResponse,
  timestateResponseSchema,
} from "@timestate/packages-errors";
import { publicProcedure, rpcBase, runEnvelope } from "@timestate/packages-rpc";
import { z } from "zod";
import { BETTER_AUTH_ROUTE_PREFIX } from "./auth.constants.js";
import type { TimestateAuth } from "./auth.server.js";

const credentials = z.object({ email: z.email(), password: z.string().min(1) }).strict();
const signUpInput = rpcProcedureInput({
  body: credentials.extend({ name: z.string().trim().min(1) }),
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

export function createAuthRpcRouter(auth: TimestateAuth, baseUrl: string) {
  const authOrigin = new URL(baseUrl).origin;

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
    if (origin !== null && origin !== authOrigin) {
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
      .input(emptyInput.clientSchema)
      .output(sessionOutput)
      .handler(({ context, input }) => {
        context.resHeaders?.set("cache-control", "no-store");
        return runEnvelope(context, { procedure: "auth.session" }, emptyInput, input, async () =>
          context.user === null ? null : { id: context.user.id, roles: [...context.user.roles] },
        );
      }),
    signOut: publicProcedure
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
