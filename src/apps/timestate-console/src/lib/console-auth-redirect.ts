import { defaultLocale } from "@timestate/feature-intl";
import { localAuthRedirect } from "@timestate/module-auth/client";
import {
  absoluteAppHref,
  buildAuthUrl,
  safeAppReturnTo,
} from "@timestate/packages-config/auth-redirect";
import { routeHref, urlRegistry } from "@timestate/packages-config/url-registry";

import { env } from "@/env";

const origins = {
  authOrigin: env.VITE_AUTH_ORIGIN,
  webOrigin: env.VITE_WEB_ORIGIN,
  consoleOrigin: env.VITE_CONSOLE_ORIGIN,
  gatewayOrigin: env.VITE_GATEWAY_ORIGIN,
};

function consoleDashboard() {
  return absoluteAppHref(
    "console",
    urlRegistry.console.dashboard.path,
    origins.consoleOrigin,
    origins.gatewayOrigin,
  );
}

/** The old Console sign-in accepted local relative paths only. Preserve that restriction. */
export function consoleLoginUrl(
  localPath: string | undefined = urlRegistry.console.dashboard.path,
) {
  const validPath = localAuthRedirect(localPath, origins.consoleOrigin);
  const candidate = validPath
    ? absoluteAppHref("console", validPath, origins.consoleOrigin, origins.gatewayOrigin)
    : consoleDashboard();
  const returnTo = safeAppReturnTo(candidate, origins, consoleDashboard());
  return buildAuthUrl(
    origins.authOrigin,
    defaultLocale,
    "sign-in",
    returnTo,
    origins.gatewayOrigin,
  );
}

/** Explicit sign-out never carries a stale protected-page return target. */
export function consoleSignedOutUrl() {
  return buildAuthUrl(
    origins.authOrigin,
    defaultLocale,
    "sign-in",
    undefined,
    origins.gatewayOrigin,
  );
}

export function consoleAccountUrl() {
  return absoluteAppHref(
    "auth",
    routeHref(urlRegistry.auth.account, { locale: defaultLocale }),
    origins.authOrigin,
    origins.gatewayOrigin,
  );
}
