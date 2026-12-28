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

/** Redirect previously published personal paths to the canonical Web Account route registry. */
export function aliasPersonalHref(
  locale: string,
  location: { pathname: string; searchStr: string; hash: string },
) {
  const relative = location.pathname
    .slice(routeHref(urlRegistry.web.localeRoot, { locale }).length + 1)
    .replace(/\/$/, "");
  const segments = relative.split("/");
  if (segments[0] === "account") segments.shift();
  const options = { search: location.searchStr, hash: location.hash };
  const [section, id] = segments;
  try {
    let href = routeHref(urlRegistry.web.account, { locale }, options);
    if (section === "notifications")
      href = routeHref(urlRegistry.web.notifications, { locale }, options);
    if (section === "activity")
      href = id
        ? routeHref(
            urlRegistry.web.accountActivityDetail,
            { locale, activityId: decodeURIComponent(id) },
            options,
          )
        : routeHref(urlRegistry.web.accountActivity, { locale }, options);
    return href;
  } catch {
    return undefined;
  }
}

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
