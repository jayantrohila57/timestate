import {
  type AuthAppOrigins,
  absoluteAppHref,
  safeAppReturnTo,
} from "@timestate/packages-config/auth-redirect";
import { routeHref, urlRegistry } from "@timestate/packages-config/url-registry";

import { env } from "@/env";

const origins: AuthAppOrigins = {
  webOrigin: env.VITE_WEB_ORIGIN,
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
      destination = new URL(legacyRedirect, origins.webOrigin).href;
    } catch {
      return fallback;
    }
  }
  return safeAppReturnTo(destination, origins, fallback);
}
export function authDestinationPath(locale: string, returnTo?: string, legacyRedirect?: string) {
  const url = new URL(authDestination(locale, returnTo, legacyRedirect));
  return url.pathname + url.search + url.hash;
}
