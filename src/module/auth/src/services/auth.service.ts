import { BETTER_AUTH_ROUTE_PREFIX, type TimestateAuth } from "@timestate/feature-auth";
import { absoluteAppHref, safeAppReturnTo } from "@timestate/packages-config/auth-redirect";
import { routeHref, urlRegistry } from "@timestate/packages-config/url-registry";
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
  readonly providers?: { google: boolean; github: boolean; magicLink: boolean };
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

  async function perform(
    path:
      | "sign-up/email"
      | "sign-in/email"
      | "sign-in/magic-link"
      | "sign-in/social"
      | "sign-out"
      | "update-user"
      | "revoke-session"
      | "change-password"
      | "revoke-other-sessions",
    requestHeaders: Readonly<Record<string, string>>,
    responseHeaders: Headers | undefined,
    body: object,
    clientIp: string | undefined,
  ): Promise<Response | TimestateResponse<null>> {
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

    return response;
  }
  async function mutate(...args: Parameters<typeof perform>): Promise<TimestateResponse<null>> {
    const response = await perform(...args);
    if (!(response instanceof Response)) return response;
    if (!args[2])
      return error("Authentication requires an HTTP response", { code: "AUTH_TRANSPORT_REQUIRED" });
    return finishAuthResponse(response, args[2]);
  }
  function destinations(input: { locale: string; returnTo?: string | undefined }) {
    const webOrigin = options.clientOrigins?.[0] ?? authOrigin;
    const fallback = absoluteAppHref(
      "web",
      routeHref(urlRegistry.web.overview, { locale: input.locale }),
      webOrigin,
    );
    const errorCallbackURL = new URL(
      routeHref(urlRegistry.web.signIn, { locale: input.locale }),
      webOrigin,
    );
    errorCallbackURL.searchParams.set("authError", "1");
    return {
      callbackURL: safeAppReturnTo(input.returnTo, { webOrigin }, fallback),
      errorCallbackURL: errorCallbackURL.href,
    };
  }
  async function magic(
    input: {
      locale: string;
      email: string;
      name?: string | undefined;
      returnTo?: string | undefined;
    },
    headers: Readonly<Record<string, string>>,
    res: Headers | undefined,
    clientIp: string | undefined,
  ) {
    const { email, name } = input;
    return mutate(
      "sign-in/magic-link",
      headers,
      res,
      { email, ...(name ? { name } : {}), ...destinations(input) },
      clientIp,
    );
  }
  async function social(
    input: { locale: string; provider: "google" | "github"; returnTo?: string | undefined },
    headers: Readonly<Record<string, string>>,
    res: Headers | undefined,
    clientIp: string | undefined,
  ): Promise<TimestateResponse<{ url: string }>> {
    const response = await perform(
      "sign-in/social",
      headers,
      res,
      { provider: input.provider, ...destinations(input), disableRedirect: true },
      clientIp,
    );
    if (!(response instanceof Response)) return response as TimestateResponse<never>;
    if (!res)
      return error("Authentication requires an HTTP response", { code: "AUTH_TRANSPORT_REQUIRED" });
    const mapped = finishAuthResponse(response, res);
    if (mapped.status !== "success") return mapped as TimestateResponse<never>;
    try {
      const data = (await response.json()) as { url?: unknown };
      if (typeof data.url !== "string") throw new Error("INVALID_AUTH_URL");
      const url = new URL(data.url);
      const host = input.provider === "google" ? "accounts.google.com" : "github.com";
      if (url.protocol !== "https:" || url.hostname !== host || url.username || url.password)
        throw new Error("INVALID_AUTH_URL");
      return success({ url: url.href });
    } catch {
      return error("Authentication service unavailable", { code: "AUTH_UNAVAILABLE" });
    }
  }

  return { mutate, magic, social };
}
