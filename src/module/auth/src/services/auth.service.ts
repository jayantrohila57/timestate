import { BETTER_AUTH_ROUTE_PREFIX, type TimestateAuth } from "@timestate/feature-auth";
import { error, failed, success, type TimestateResponse } from "@timestate/packages-errors";

const forwardedHeaders = [
  "cookie",
  "origin",
  "referer",
  "sec-fetch-dest",
  "sec-fetch-mode",
  "sec-fetch-site",
  "user-agent",
];

function finishAuthResponse(response: Response, responseHeaders: Headers): TimestateResponse<null> {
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

export type CreateAuthRpcRouterOptions = {
  /** SPA origins allowed on auth mutations (must match Better Auth `trustedOrigins`). */
  readonly clientOrigins?: readonly string[];
};

export function createAuthService(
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
    path:
      | "sign-up/email"
      | "sign-in/email"
      | "sign-out"
      | "update-user"
      | "revoke-session"
      | "change-password"
      | "revoke-other-sessions",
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

    return finishAuthResponse(response, responseHeaders);
  }

  return { mutate };
}
