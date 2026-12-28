import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { SectionTabs } from "@timestate/feature-shell-kit";
import {
  committedRoutePathname,
  LocalizedRouteIndicators,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import {
  isRoutePath,
  routeHref,
  routeIdOf,
  urlNavigation,
  urlNavigationGroups,
} from "@timestate/packages-config/url-registry";

import { webRouteIcons } from "@/lib/library-navigation";

export const Route = createFileRoute("/$locale/_authenticated/library")({
  component: LibrarySection,
});

function LibrarySection() {
  const { locale } = Route.useParams();
  const pathname = useRouterState({ select: committedRoutePathname });
  const navigate = useNavigate();
  const t = useTranslations();
  const resourcesLabel = t(urlNavigationGroups["web.resources"].labelKey);
  const tabViews = useRoutePresentationList(
    urlNavigation.web.libraryTabs.map((route) => routeIdOf("web", route)),
    "tab",
  );
  const items = urlNavigation.web.libraryTabs.map((route, index) => {
    const view = tabViews[index];
    return {
      value: route.path,
      label: t(view?.labelKey ?? route.labelKey),
      href: routeHref(route, { locale }),
      icon: webRouteIcons[route.icon],
      indicators: view ? <LocalizedRouteIndicators presentation={view} /> : undefined,
    };
  });
  const active =
    [...items].reverse().find((item) => isRoutePath(pathname, item.href, true))?.value ??
    urlNavigation.web.libraryTabs[0].path;
  return (
    <>
      <SectionTabs
        sectionPath={routeHref(urlNavigation.web.libraryTabs[0], { locale })}
        label={resourcesLabel}
        title={resourcesLabel}
        description={t("Web.sections.resourcesDescription")}
        items={items}
        active={active}
        onNavigate={(href) => {
          void navigate({ href });
        }}
      >
        <Outlet />
      </SectionTabs>
    </>
  );
}
