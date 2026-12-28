import { createFileRoute, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { SectionTabs } from "@timestate/feature-shell-kit";
import {
  LocalizedRouteIndicators,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import { publicAppPath } from "@timestate/packages-config/auth-redirect";
import {
  isRoutePath,
  routeHref,
  routeIdOf,
  urlNavigation,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

import { env } from "@/env";

export const Route = createFileRoute("/$locale/_authenticated/account")({
  component: PersonalSection,
});

function PersonalSection() {
  const { locale } = Route.useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const t = useTranslations();
  const account = urlRegistry.auth.account;
  const parentView = useRoutePresentation("auth.account", "breadcrumb");
  const tabViews = useRoutePresentationList(
    urlNavigation.auth.personal.map((route) => routeIdOf("auth", route)),
    "tab",
  );
  const items = urlNavigation.auth.personal.map((route, index) => {
    const view = tabViews[index];
    return {
      value: route.path,
      label: t(view?.labelKey ?? route.labelKey),
      href: publicAppPath("auth", routeHref(route, { locale }), env.VITE_GATEWAY_ORIGIN),
      internalHref: routeHref(route, { locale }),
      indicators: view ? <LocalizedRouteIndicators presentation={view} /> : undefined,
    };
  });
  const active =
    [...items].reverse().find((item) => isRoutePath(location.pathname, item.internalHref, true))
      ?.value ?? account.path;
  return (
    <SectionTabs
      sectionPath={routeHref(account, { locale })}
      publicSectionPath={publicAppPath(
        "auth",
        routeHref(account, { locale }),
        env.VITE_GATEWAY_ORIGIN,
      )}
      label={t(parentView.titleKey)}
      title={t(parentView.titleKey)}
      description={t(parentView.descriptionKey ?? account.descriptionKey)}
      items={items}
      active={active}
      onNavigate={(href) => {
        void navigate({ href });
      }}
    >
      <Outlet />
    </SectionTabs>
  );
}
