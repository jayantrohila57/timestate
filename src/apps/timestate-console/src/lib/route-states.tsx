import type { ErrorComponentProps } from "@tanstack/react-router";
import type { RouteStateKind } from "@timestate/feature-shell-kit";

import { useRouter, useRouterState } from "@tanstack/react-router";

import { getMessages } from "@timestate/feature-intl";
import { classifyRouteError, RouteStateView } from "@timestate/feature-shell-kit";
import { publicAppPath } from "@timestate/packages-config/auth-redirect";
import { isRoutePath, urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { env } from "@/env";
import { consoleApiPreferences } from "@/lib/console-intl";

function AppRouteState({ kind, retry }: { kind: RouteStateKind; retry?: () => Promise<void> }) {
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const locale = consoleApiPreferences.locale;
  const home = urlRegistry.console.dashboard.path;
  let sectionFallback: string = home;
  if (isRoutePath(pathname, urlRegistry.console.management.path, true))
    sectionFallback = urlRegistry.console.users.path;
  if (isRoutePath(pathname, urlRegistry.console.system.path, true))
    sectionFallback = urlRegistry.console.audits.path;
  const sectionHome =
    [...urlNavigation.console.management, ...urlNavigation.console.system].find((route) =>
      isRoutePath(pathname, route.path, true),
    )?.path ?? sectionFallback;

  const publicHome = publicAppPath("console", home, env.VITE_GATEWAY_ORIGIN);
  const publicSectionHome = publicAppPath("console", sectionHome, env.VITE_GATEWAY_ORIGIN);
  const go = (href: string) => {
    if (href === publicHome || href === publicSectionHome) void router.navigate({ href });
  };
  const back =
    sectionHome !== home && sectionHome !== pathname.replace(/\/$/, "")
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
