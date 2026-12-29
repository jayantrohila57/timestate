import type { TimestateAuth } from "@timestate/feature-auth";
import type { Db } from "@timestate/packages-db";
import type { ConnectionProvider } from "../schema/auth.connection.schema.js";
import type { CreateAuthRpcRouterOptions } from "./auth.service.js";

import { BETTER_AUTH_ROUTE_PREFIX } from "@timestate/feature-auth";
import { absoluteAppHref, safeAppReturnTo } from "@timestate/packages-config/auth-redirect";
import { routeHref, urlRegistry } from "@timestate/packages-config/url-registry";
import { error, failed, success, type TimestateResponse } from "@timestate/packages-errors";

import {
  authConnectionRepository,
  type ConnectionRepository,
  type ConnectionState,
} from "../repositories/auth.connection.repository.js";

type Providers = NonNullable<CreateAuthRpcRouterOptions["providers"]>;
type RequestContext = {
  db: Db;
  ownerId: string;
  headers: Readonly<Record<string, string>>;
  responseHeaders: Headers | undefined;
  clientIp?: string | undefined;
};
const unavailable = () => error("Authentication service unavailable", { code: "AUTH_UNAVAILABLE" });
const denied = () => failed("Authentication request rejected", { code: "AUTH_REJECTED" });
const busy = () =>
  failed("Another connection change is in progress. Try again.", { code: "CONFLICT" });
const providersOff = { google: false, github: false, magicLink: false };

export function usableAfterUnlink(
  state: ConnectionState,
  removeId: string,
  providers: Providers,
): boolean {
  // A verified email is necessary to trust either the fallback mailbox or the local social association.
  return (
    state.emailVerified &&
    state.accounts.length > 1 &&
    (providers.magicLink ||
      state.accounts.some(
        (row) =>
          row.id !== removeId &&
          ((row.provider === "google" && providers.google) ||
            (row.provider === "github" && providers.github)),
      ))
  );
}
function responseError(response: Response, res: Headers) {
  if (response.status === 429) {
    const retryAfter = response.headers.get("retry-after");
    if (retryAfter) res.set("retry-after", retryAfter);
    return failed("Too many authentication attempts", { code: "RATE_LIMITED" });
  }
  if (response.status >= 500) return unavailable();
  return denied();
}
async function providerAuthorizationUrl(
  response: Response,
  provider: ConnectionProvider,
): Promise<TimestateResponse<{ url: string }>> {
  try {
    const data = (await response.json()) as { url?: unknown };
    if (typeof data.url !== "string") return unavailable();
    const url = new URL(data.url);
    const host = provider === "google" ? "accounts.google.com" : "github.com";
    if (
      url.protocol !== "https:" ||
      url.hostname !== host ||
      url.username ||
      url.password ||
      url.port
    )
      return unavailable();
    return success({ url: url.href }, "Provider authorization started");
  } catch {
    return unavailable();
  }
}
const forwardedHeaders = [
  "cookie",
  "origin",
  "referer",
  "sec-fetch-dest",
  "sec-fetch-mode",
  "sec-fetch-site",
  "user-agent",
];
export function createConnectionService(
  auth: TimestateAuth,
  baseUrl: string,
  options: CreateAuthRpcRouterOptions = {},
  repository: ConnectionRepository = authConnectionRepository,
) {
  const authOrigin = new URL(baseUrl).origin;
  const webOrigin = options.clientOrigins?.[0] ?? authOrigin;
  const allowedOrigins = new Set([
    authOrigin,
    ...(options.clientOrigins ?? []).map((origin) => new URL(origin).origin),
  ]);
  const providers = options.providers ?? providersOff;
  // Avoid consuming every pooled connection with nested SDK calls under transaction locks.
  // Across instances the database advisory lock provides per-owner serialization.
  let unlinkInProgress = false;
  async function requestHeaders(ctx: RequestContext): Promise<Headers | null> {
    if (!ctx.responseHeaders) return null;
    ctx.responseHeaders.set("cache-control", "no-store");
    const headers = new Headers({ "content-type": "application/json" });
    for (const key of forwardedHeaders)
      if (ctx.headers[key] !== undefined) headers.set(key, ctx.headers[key]);
    const origin = headers.get("origin");
    if (origin !== null && !allowedOrigins.has(origin)) return null;
    if (!headers.has("cookie")) return null;
    if (ctx.clientIp) headers.set("x-forwarded-for", ctx.clientIp);
    const session = await auth.api.getSession({ headers, query: { disableCookieCache: true } });
    if (session?.user.id !== ctx.ownerId) return null;
    return headers;
  }
  async function perform(
    path: "link-social" | "unlink-account",
    headers: Headers,
    res: Headers,
    body: object,
  ) {
    const result = await auth.handler(
      new Request(new URL(`${BETTER_AUTH_ROUTE_PREFIX}/${path}`, baseUrl), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      }),
    );
    for (const cookie of result.headers.getSetCookie()) res.append("set-cookie", cookie);
    return result;
  }
  return {
    async link(
      input: { locale: string; provider: ConnectionProvider; returnTo?: string | undefined },
      ctx: RequestContext,
    ): Promise<TimestateResponse<{ url: string }>> {
      if (!ctx.responseHeaders) return unavailable();
      const headers = await requestHeaders(ctx);
      if (!headers) return denied();
      if (!providers[input.provider]) return unavailable();
      const state = await repository.read(ctx.db, ctx.ownerId);
      if (!state?.emailVerified)
        return failed("Verify your account email before linking a provider", {
          code: "VALIDATION_FAILED",
        });
      if (state.accounts.some((row) => row.provider === input.provider))
        return failed("Provider is already connected", { code: "CONFLICT" });
      const fallback = absoluteAppHref(
        "web",
        routeHref(urlRegistry.web.overview, { locale: input.locale }),
        webOrigin,
      );
      const callbackURL = safeAppReturnTo(input.returnTo, { webOrigin }, fallback);
      const errorCallback = new URL(callbackURL);
      errorCallback.searchParams.set("authLinkError", "1");
      const response = await perform("link-social", headers, ctx.responseHeaders, {
        provider: input.provider,
        callbackURL,
        errorCallbackURL: errorCallback.href,
        disableRedirect: true,
      });
      if (!response.ok) return responseError(response, ctx.responseHeaders);
      return providerAuthorizationUrl(response, input.provider);
    },
    async unlink(
      provider: ConnectionProvider,
      ctx: RequestContext,
    ): Promise<TimestateResponse<null>> {
      if (!ctx.responseHeaders) return unavailable();
      const responseHeaders = ctx.responseHeaders;
      const headers = await requestHeaders(ctx);
      if (!headers) return denied();
      if (unlinkInProgress) return busy();
      unlinkInProgress = true;
      try {
        const result = await repository.locked(ctx.db, ctx.ownerId, async (state) => {
          const matches = state?.accounts.filter((row) => row.provider === provider) ?? [];
          const target = matches[0];
          if (!(state && target))
            return failed("Connected account not found", { code: "NOT_FOUND" });
          if (matches.length !== 1)
            return failed(
              "Multiple accounts are connected for this provider. Unlink unavailable.",
              { code: "CONFLICT" },
            );
          if (!usableAfterUnlink(state, target.id, providers))
            return failed(
              "Keep at least one verified sign-in method before disconnecting this provider",
              { code: "VALIDATION_FAILED" },
            );
          const response = await perform("unlink-account", headers, responseHeaders, {
            accountId: target.id,
          });
          if (!response.ok) return responseError(response, responseHeaders);
          const data = (await response.json().catch(() => null)) as { status?: boolean } | null;
          return data?.status === true ? success(null, "Provider disconnected") : unavailable();
        });
        return result ?? busy();
      } finally {
        unlinkInProgress = false;
      }
    },
  };
}
