import {
  type AuthAppOrigins,
  absoluteAppHref,
  safeAppReturnTo,
} from "@timestate/packages-config/auth-redirect";
import { routeHref, urlRegistry } from "@timestate/packages-config/url-registry";

import { env } from "@/env";

const origins: AuthAppOrigins = {
  authOrigin: env.VITE_AUTH_ORIGIN,
  webOrigin: env.VITE_WEB_ORIGIN,
  consoleOrigin: env.VITE_CONSOLE_ORIGIN,
  gatewayOrigin: env.VITE_GATEWAY_ORIGIN,
};

export function authDestination(locale: string, returnTo?: string, legacyRedirect?: string) {
  const fallback = absoluteAppHref(
    "web",
    routeHref(urlRegistry.web.overview, { locale }),
    origins.webOrigin,
    origins.gatewayOrigin,
  );
  let destination = returnTo;
  if (!destination && legacyRedirect) {
    try {
      destination =
        legacyRedirect.startsWith("/") && !legacyRedirect.startsWith("//")
          ? absoluteAppHref("auth", legacyRedirect, origins.authOrigin, origins.gatewayOrigin)
          : new URL(legacyRedirect, origins.authOrigin).href;
    } catch {
      return fallback;
    }
  }
  return safeAppReturnTo(destination, origins, fallback);
}

export function libraryHref(locale: string) {
  return absoluteAppHref(
    "web",
    routeHref(urlRegistry.web.library, { locale }),
    origins.webOrigin,
    origins.gatewayOrigin,
  );
}
