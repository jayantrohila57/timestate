import type { ErrorComponentProps } from "@tanstack/react-router";
import type { RouteStateKind } from "@timestate/feature-shell-kit";

import { useRouter, useRouterState } from "@tanstack/react-router";

import { defaultLocale, getMessages, isSupportedLocale } from "@timestate/feature-intl";
import { classifyRouteError, RouteStateView } from "@timestate/feature-shell-kit";
import { publicAppPath } from "@timestate/packages-config/auth-redirect";
import { isRoutePath, routeHref, urlRegistry } from "@timestate/packages-config/url-registry";

import { env } from "@/env";

function AppRouteState({ kind, retry }: { kind: RouteStateKind; retry?: () => Promise<void> }) {
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const segment = pathname.split("/")[1] ?? "";
  const locale = isSupportedLocale(segment) ? segment : defaultLocale;
  const home = routeHref(urlRegistry.auth.account, { locale });
  const activity = routeHref(urlRegistry.auth.activity, { locale });
  const sectionHome =
    isRoutePath(pathname, activity, true) && !isRoutePath(pathname, activity) ? activity : home;

  const publicHome = publicAppPath("auth", home, env.VITE_GATEWAY_ORIGIN);
  const publicSectionHome = publicAppPath("auth", sectionHome, env.VITE_GATEWAY_ORIGIN);
  const go = (href: string) => {
    if (href === publicHome || href === publicSectionHome) void router.navigate({ href });
  };
  const back =
    sectionHome !== home && !isRoutePath(pathname, sectionHome)
      ? { href: publicSectionHome, onNavigate: go }
      : undefined;
  return (
    <RouteStateView
      kind={kind}
      copy={getMessages(locale).RouteStates}
      locale={locale}
      direction={locale === "ur-IN" ? "rtl" : "ltr"}
      home={{ href: publicHome, onNavigate: go }}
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
