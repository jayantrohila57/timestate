import type { ErrorComponentProps } from "@tanstack/react-router";
import type { RouteStateKind } from "@timestate/feature-shell-kit";

import { useRouter, useRouterState } from "@tanstack/react-router";

import { defaultLocale, getMessages, isSupportedLocale } from "@timestate/feature-intl";
import { classifyRouteError, RouteStateView } from "@timestate/feature-shell-kit";
import {
  isRoutePath,
  routeHref,
  urlNavigation,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

function AppRouteState({ kind, retry }: { kind: RouteStateKind; retry?: () => Promise<void> }) {
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const segment = pathname.split("/")[1] ?? "";
  const locale = isSupportedLocale(segment) ? segment : defaultLocale;
  const home = routeHref(urlRegistry.web.overview, { locale });
  const library = routeHref(urlRegistry.web.library, { locale });
  const child = urlNavigation.web.libraryChildren.find((item) =>
    isRoutePath(pathname, routeHref(item, { locale }), true),
  );
  const account = routeHref(urlRegistry.web.account, { locale });
  const activity = routeHref(urlRegistry.web.accountActivity, { locale });
  const fallback = isRoutePath(pathname, activity, true)
    ? activity
    : isRoutePath(pathname, account, true)
      ? account
      : isRoutePath(pathname, library, true)
        ? library
        : home;
  const sectionHome = child ? routeHref(child, { locale }) : fallback;

  const go = (href: string) => {
    if (href === home || href === sectionHome) void router.navigate({ href });
  };
  const back =
    sectionHome !== home && sectionHome !== pathname.replace(/\/$/, "")
      ? { href: sectionHome, onNavigate: go }
      : undefined;
  return (
    <RouteStateView
      kind={kind}
      copy={getMessages(locale).RouteStates}
      locale={locale}
      direction={locale === "ur-IN" ? "rtl" : "ltr"}
      home={{ href: home, onNavigate: go }}
      {...(back ? { back } : {})}
      {...(retry ? { retry } : {})}
    />
  );
}

export function RoutePending() {
  return <AppRouteState kind="pending" />;
}

export function RouteNotFound() {
  return <AppRouteState kind="notFound" />;
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const kind = classifyRouteError(error);
  async function retry() {
    await router.invalidate();
    reset();
  }
  return <AppRouteState kind={kind} retry={retry} />;
}
