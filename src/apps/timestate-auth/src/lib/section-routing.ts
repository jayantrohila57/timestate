import { routeHref, urlRegistry } from "@timestate/packages-config/url-registry";

type RouteLocation = { pathname: string; searchStr: string; hash: string };

export function resolveLegacyAuthHref(location: RouteLocation, locale: string) {
  const relative = location.pathname
    .slice(routeHref(urlRegistry.auth.localeRoot, { locale }).length + 1)
    .replace(/\/$/, "");
  const options = { search: location.searchStr, hash: location.hash };
  if (relative === "activity") return routeHref(urlRegistry.auth.activity, { locale }, options);
  if (relative === "notifications")
    return routeHref(urlRegistry.auth.notifications, { locale }, options);
  const match = /^activity\/([^/]+)$/.exec(relative);
  if (!match?.[1]) return undefined;
  try {
    return routeHref(
      urlRegistry.auth.activityDetail,
      { locale, activityId: decodeURIComponent(match[1]) },
      options,
    );
  } catch {
    return undefined;
  }
}
