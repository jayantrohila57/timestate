import { z } from "zod";

import {
  isProtectedReturnPath,
  routeHref,
  type UrlApp,
  urlLocales,
  urlRegistry,
} from "./url-registry.js";

export const browserOriginSchema = z
  .url()
  .refine((value) => {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      !url.username &&
      !url.password &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash
    );
  }, "An HTTP(S) origin without credentials, path, query or fragment is required")
  .transform((value) => new URL(value).origin);

export const gatewayOriginSchema = z.enum([
  "http://timestate.localhost",
  "https://timestate.localhost",
]);

export const authAppOriginsSchema = z.object({
  VITE_GATEWAY_ORIGIN: gatewayOriginSchema.optional(),
  VITE_API_ORIGIN: browserOriginSchema.default("http://localhost:4001"),
  VITE_AUTH_ORIGIN: browserOriginSchema.default("http://localhost:4008"),
  VITE_WEB_ORIGIN: browserOriginSchema.default("http://localhost:4000"),
  VITE_CONSOLE_ORIGIN: browserOriginSchema.default("http://localhost:4007"),
});
export type AuthAppOrigins = {
  authOrigin: string;
  webOrigin: string;
  consoleOrigin: string;
  gatewayOrigin?: string | undefined;
};

/** The gateway is opt-in; independent developer ports retain their original defaults. */
export function withGatewayOrigins<T extends z.infer<typeof authAppOriginsSchema>>(env: T): T {
  const gateway = env.VITE_GATEWAY_ORIGIN;
  if (!gateway) return env;
  return {
    ...env,
    VITE_API_ORIGIN: gateway,
    VITE_AUTH_ORIGIN: gateway,
    VITE_WEB_ORIGIN: gateway,
    VITE_CONSOLE_ORIGIN: gateway,
  };
}

export function appBasepath(app: UrlApp, gatewayOrigin?: string): string {
  return gatewayOrigin && app !== "web" ? `/${app}` : "/";
}

/** Registry paths stay app-relative; only browser-facing links gain the gateway mount. */
export function publicAppPath(app: UrlApp, path: string, gatewayOrigin?: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error("Invalid app path");
  const basepath = appBasepath(app, gatewayOrigin);
  return basepath === "/" ? path : `${basepath}${path}`;
}

export function absoluteAppHref(
  app: UrlApp,
  path: string,
  origin: string,
  gatewayOrigin?: string,
): string {
  return new URL(publicAppPath(app, path, gatewayOrigin), browserOriginSchema.parse(origin)).href;
}

function internalReturnPath(app: UrlApp, pathname: string, gatewayOrigin?: string) {
  const basepath = appBasepath(app, gatewayOrigin);
  if (basepath === "/") return pathname;
  if (!pathname.startsWith(`${basepath}/`)) return undefined;
  return pathname.slice(basepath.length);
}

/** Legacy URLs once placed a Web locale before the Console mount. Console itself is unlocalized. */
export function canonicalConsoleGatewayPath(pathname: string): string {
  const segments = pathname.split("/");
  const beforeMount =
    urlLocales.some((locale) => locale === segments[1]) && segments[2] === "console";
  const afterMount =
    segments[1] === "console" && urlLocales.some((locale) => locale === segments[2]);
  if (!(beforeMount || afterMount)) return pathname;
  const suffix = `/${segments.slice(3).join("/")}`;
  if (suffix === "/") return `/console${urlRegistry.console.dashboard.path}`;
  return isProtectedReturnPath("console", suffix) ? `/console${suffix}` : pathname;
}

function trustedReturnTo(value: string, origins: AuthAppOrigins): string | undefined {
  try {
    if (
      value !== value.trim() ||
      value.includes("\\") ||
      Array.from(value).some(
        (character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
      )
    )
      return undefined;
    const url = new URL(value);
    if (
      !(url.protocol === "http:" || url.protocol === "https:") ||
      url.username ||
      url.password ||
      /%2f|%5c|%00/i.test(url.pathname) ||
      url.pathname.includes("//")
    )
      return undefined;
    if (origins.gatewayOrigin === url.origin) {
      url.pathname = canonicalConsoleGatewayPath(url.pathname);
    }
    const rules = [
      { origin: browserOriginSchema.parse(origins.authOrigin), app: "auth" },
      { origin: browserOriginSchema.parse(origins.webOrigin), app: "web" },
      { origin: browserOriginSchema.parse(origins.consoleOrigin), app: "console" },
    ] as const;
    if (
      !rules.some((rule) => {
        const pathname = internalReturnPath(rule.app, url.pathname, origins.gatewayOrigin);
        return (
          rule.origin === url.origin &&
          pathname !== undefined &&
          isProtectedReturnPath(rule.app, pathname)
        );
      })
    )
      return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

/** Validate absolute cross-app return paths. The fallback must itself be a configured protected destination. */
export function safeAppReturnTo(
  value: string | null | undefined,
  origins: AuthAppOrigins,
  fallback: string,
): string {
  const safeFallback = trustedReturnTo(fallback, origins);
  if (!safeFallback) throw new Error("Invalid authentication fallback destination");
  return (value && trustedReturnTo(value, origins)) || safeFallback;
}

/** Protected browser history destinations only; public sign-in and external URLs are never Back targets. */
export function createAppBackNavigation(
  app: UrlApp,
  origins: AuthAppOrigins,
  fallbackHref: string,
) {
  const fallback = safeAppReturnTo(undefined, origins, fallbackHref);
  const appOrigin = {
    web: origins.webOrigin,
    auth: origins.authOrigin,
    console: origins.consoleOrigin,
  }[app];
  return {
    fallbackHref: fallback,
    isTrustedHref: (href: string) => trustedReturnTo(href, origins) !== undefined,
    trustedHref: (href: string) => trustedReturnTo(href, origins),
    isSameAppHref: (href: string) => {
      const trusted = trustedReturnTo(href, origins);
      if (!trusted) return false;
      const url = new URL(trusted);
      const pathname = internalReturnPath(app, url.pathname, origins.gatewayOrigin);
      return (
        url.origin === browserOriginSchema.parse(appOrigin) &&
        pathname !== undefined &&
        isProtectedReturnPath(app, pathname)
      );
    },
  };
}

export function buildAuthUrl(
  authOrigin: string,
  locale: string,
  mode: "sign-in" | "sign-up" | "account",
  returnTo?: string,
  gatewayOrigin?: string,
): string {
  const target = {
    "sign-in": urlRegistry.auth.signIn,
    "sign-up": urlRegistry.auth.signUp,
    account: urlRegistry.auth.account,
  }[mode];
  const url = new URL(
    absoluteAppHref("auth", routeHref(target, { locale }), authOrigin, gatewayOrigin),
  );
  if (returnTo && mode !== "account") url.searchParams.set("returnTo", returnTo);
  return url.href;
}
