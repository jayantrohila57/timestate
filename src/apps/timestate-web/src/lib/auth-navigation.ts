import {
  type AuthAppOrigins,
  absoluteAppHref,
  buildAuthUrl,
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

export function libraryAuthHref(
  locale: string,
  mode: "sign-in" | "sign-up",
  returnTo?: string,
  legacyRedirect?: string,
) {
  const fallback = absoluteAppHref(
    "web",
    routeHref(urlRegistry.web.library, { locale }),
    origins.webOrigin,
    origins.gatewayOrigin,
  );
  let destination = returnTo;
  if (!destination && legacyRedirect) {
    try {
      destination = new URL(legacyRedirect, origins.webOrigin).href;
    } catch {
      destination = fallback;
    }
  }
  return buildAuthUrl(
    origins.authOrigin,
    locale,
    mode,
    safeAppReturnTo(destination, origins, fallback),
    origins.gatewayOrigin,
  );
}

export function authAccountHref(locale: string) {
  return absoluteAppHref(
    "auth",
    routeHref(urlRegistry.auth.account, { locale }),
    origins.authOrigin,
    origins.gatewayOrigin,
  );
}

/** Redirect previously published personal paths from Web to the central Auth route registry. */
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
    let href = routeHref(urlRegistry.auth.account, { locale }, options);
    if (section === "notifications")
      href = routeHref(urlRegistry.auth.notifications, { locale }, options);
    if (section === "activity")
      href = id
        ? routeHref(
            urlRegistry.auth.activityDetail,
            { locale, activityId: decodeURIComponent(id) },
            options,
          )
        : routeHref(urlRegistry.auth.activity, { locale }, options);
    return absoluteAppHref("auth", href, origins.authOrigin, origins.gatewayOrigin);
  } catch {
    return undefined;
  }
}
