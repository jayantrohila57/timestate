import type { RouteId } from "@timestate/packages-config/url-registry";
import type { ReactNode } from "react";

import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { SectionTabs } from "@timestate/feature-shell-kit";
import {
  committedRoutePathname,
  LocalizedRouteIndicators,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import {
  isRoutePath,
  routeHref,
  routeIdOf,
  type urlNavigation,
} from "@timestate/packages-config/url-registry";

import { webRouteIcons } from "@/lib/library-navigation";

type FinanceDomain = (typeof urlNavigation.web.finance)[number];

export function FinanceSection({
  domain,
  children,
}: {
  domain: FinanceDomain;
  children: ReactNode;
}) {
  const t = useTranslations();
  const pathname = useRouterState({ select: committedRoutePathname });
  const locale = pathname.split("/")[1] ?? "en-IN";
  const navigate = useNavigate();
  const view = useRoutePresentation(routeIdOf("web", domain.parent) as RouteId, "breadcrumb");
  const tabs = useRoutePresentationList(
    domain.children.map((route) => routeIdOf("web", route)),
    "tab",
  );
  const items = domain.children.map((route, index) => ({
    value: route.path,
    label: t(tabs[index]?.labelKey ?? route.labelKey),
    href: routeHref(route, { locale }),
    icon: webRouteIcons[route.icon],
    indicators: tabs[index] ? <LocalizedRouteIndicators presentation={tabs[index]} /> : undefined,
  }));
  const active = items.find((item) => isRoutePath(pathname, item.href, true))?.value ?? "";

  return (
    <SectionTabs
      sectionPath={routeHref(domain.parent, { locale })}
      label={t(view.titleKey)}
      title={t(view.titleKey)}
      description={t(view.descriptionKey ?? domain.parent.descriptionKey)}
      items={items}
      active={active}
      onNavigate={(href) => void navigate({ href })}
    >
      {children}
    </SectionTabs>
  );
}
