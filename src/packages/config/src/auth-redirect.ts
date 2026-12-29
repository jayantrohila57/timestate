import { z } from "zod";

import { isProtectedReturnPath, routeHref, type UrlApp, urlRegistry } from "./url-registry.js";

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

export const authAppOriginsSchema = z.object({
  VITE_API_ORIGIN: browserOriginSchema.default("http://localhost:4000"),
  VITE_WEB_ORIGIN: browserOriginSchema.default("http://localhost:4000"),
});
export type AuthAppOrigins = { webOrigin: string };
export function appBasepath(_app: UrlApp): string {
  return "/";
}
export function publicAppPath(_app: UrlApp, path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error("Invalid app path");
  return path;
}
export function absoluteAppHref(app: UrlApp, path: string, origin: string): string {
  return new URL(publicAppPath(app, path), browserOriginSchema.parse(origin)).href;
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
    const rules = [{ origin: browserOriginSchema.parse(origins.webOrigin), app: "web" }] as const;
    if (
      !rules.some((rule) => {
        const pathname = url.pathname;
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
  }[app];
  return {
    fallbackHref: fallback,
    isTrustedHref: (href: string) => trustedReturnTo(href, origins) !== undefined,
    trustedHref: (href: string) => trustedReturnTo(href, origins),
    isSameAppHref: (href: string) => {
      const trusted = trustedReturnTo(href, origins);
      if (!trusted) return false;
      const url = new URL(trusted);
      const pathname = url.pathname;
      return (
        url.origin === browserOriginSchema.parse(appOrigin) &&
        pathname !== undefined &&
        isProtectedReturnPath(app, pathname)
      );
    },
  };
}

export function buildAuthUrl(
  webOrigin: string,
  locale: string,
  mode: "sign-in" | "sign-up",
  returnTo?: string,
): string {
  const target = {
    "sign-in": urlRegistry.web.signIn,
    "sign-up": urlRegistry.web.signUp,
  }[mode];
  const url = new URL(absoluteAppHref("web", routeHref(target, { locale }), webOrigin));
  if (returnTo) url.searchParams.set("returnTo", returnTo);
  return url.href;
}
