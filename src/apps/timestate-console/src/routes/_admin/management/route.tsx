import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { SectionTabs } from "@timestate/feature-shell-kit";
import {
  committedRoutePathname,
  LocalizedRouteIndicators,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import { publicAppPath } from "@timestate/packages-config/auth-redirect";
import {
  isRoutePath,
  routeIdOf,
  urlNavigation,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

import { env } from "@/env";

export const Route = createFileRoute("/_admin/management")({ component: SectionLayout });

function SectionLayout() {
  const t = useTranslations();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: committedRoutePathname });
  const parentView = useRoutePresentation("console.management", "breadcrumb");
  const tabViews = useRoutePresentationList(
    urlNavigation.console.management.map((route) => routeIdOf("console", route)),
    "tab",
  );
  const items = urlNavigation.console.management.map((route, index) => {
    const view = tabViews[index];
    return {
      value: route.path,
      label: t(view?.labelKey ?? route.labelKey),
      href: publicAppPath("console", route.path, env.VITE_GATEWAY_ORIGIN),
      indicators: view ? <LocalizedRouteIndicators presentation={view} /> : undefined,
    };
  });
  const active =
    items.find((item) => isRoutePath(pathname, item.value, true))?.value ?? items[0]?.value ?? "";

  function onNavigate(href: string) {
    const destination = items.find((item) => item.href === href);
    if (destination) void navigate({ to: destination.value });
  }
  return (
    <SectionTabs
      sectionPath={urlRegistry.console.management.path}
      publicSectionPath={publicAppPath(
        "console",
        urlRegistry.console.management.path,
        env.VITE_GATEWAY_ORIGIN,
      )}
      label={t(parentView.titleKey)}
      title={t(parentView.titleKey)}
      description={t(parentView.descriptionKey ?? urlRegistry.console.management.descriptionKey)}
      items={items}
      active={active}
      onNavigate={onNavigate}
    >
      <Outlet />
    </SectionTabs>
  );
}
