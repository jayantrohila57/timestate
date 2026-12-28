import { Link, useLocation } from "@tanstack/react-router";
import {
  ActivityIcon,
  DatabaseIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  Settings2Icon,
  Trash2Icon,
} from "lucide-react";
import { useTranslations } from "use-intl";

import {
  ShellExpandableNavGroup,
  ShellNavGroup,
  ShellNavIcon,
  ShellNavLink,
  useShellKit,
} from "@timestate/feature-shell-kit";
import {
  LocalizedRouteIndicators,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import {
  isRoutePath,
  routeHref,
  routeIdOf,
  urlNavigation,
  urlNavigationGroups,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

import { authAccountHref } from "@/lib/auth-navigation";

export const webRouteIcons = {
  "layout-dashboard": LayoutDashboardIcon,
  library: LibraryIcon,
  history: HistoryIcon,
  activity: ActivityIcon,
  trash: Trash2Icon,
  database: DatabaseIcon,
  settings: Settings2Icon,
} as const;

export function LibraryNavigation({ locale }: { locale: string }) {
  const { closeMobile } = useShellKit();
  const t = useTranslations();
  const pathname = useLocation().pathname;
  const [overview] = urlNavigation.web.main;
  const [library] = urlNavigation.web.resources;
  const overviewView = useRoutePresentation("web.overview", "sidebar");
  const libraryView = useRoutePresentation("web.library", "sidebar");
  const childViews = useRoutePresentationList(
    urlNavigation.web.libraryChildren.map((route) => routeIdOf("web", route)),
    "sidebar",
  );
  const libraryPath = routeHref(library, { locale });
  const parentActive = isRoutePath(pathname, libraryPath);
  const activeChild =
    !parentActive && isRoutePath(pathname, libraryPath, true) ? pathname : undefined;
  return (
    <>
      <ShellNavGroup label={t(urlNavigationGroups["web.main"].labelKey)}>
        <Link
          to={overview.path}
          title={t(overviewView.labelKey)}
          params={{ locale }}
          activeProps={{ "aria-current": "page" }}
          onClick={closeMobile}
        >
          <ShellNavIcon icon={webRouteIcons[overview.icon]} />
          {t(overviewView.labelKey)}
          <LocalizedRouteIndicators presentation={overviewView} />
        </Link>
      </ShellNavGroup>
      <ShellNavGroup label={t(urlNavigationGroups["web.resources"].labelKey)}>
        <ShellExpandableNavGroup
          label={t(libraryView.labelKey)}
          toggleLabel={t("Web.nav.toggleLibrary")}
          parentLink={
            <Link
              to={library.path}
              title={t(libraryView.labelKey)}
              params={{ locale }}
              activeOptions={{ exact: true }}
              activeProps={{ "aria-current": "page" }}
              onClick={closeMobile}
            >
              <ShellNavIcon icon={webRouteIcons[library.icon]} />
              {t(libraryView.labelKey)}
              <LocalizedRouteIndicators presentation={libraryView} />
            </Link>
          }
          active={parentActive}
          activeChild={activeChild}
        >
          {urlNavigation.web.libraryChildren.map((route, index) => {
            const view = childViews[index];
            return (
              <Link
                key={route.path}
                to={route.path}
                title={t(view?.labelKey ?? route.labelKey)}
                params={{ locale }}
                search={{}}
                activeOptions={{ includeSearch: false }}
                activeProps={{ "aria-current": "page" }}
                onClick={closeMobile}
              >
                <ShellNavIcon icon={webRouteIcons[route.icon]} />
                {t(view?.labelKey ?? route.labelKey)}
                {view && <LocalizedRouteIndicators presentation={view} />}
              </Link>
            );
          })}
        </ShellExpandableNavGroup>
      </ShellNavGroup>
    </>
  );
}

export function LibraryFooterNavigation({ locale }: { locale: string }) {
  const { closeMobile } = useShellKit();
  const t = useTranslations();
  const [settings] = urlNavigation.web.preferences;
  const view = useRoutePresentation("web.settings", "sidebar");
  return (
    <ShellNavGroup label={t(urlNavigationGroups["web.preferences"].labelKey)}>
      <Link
        to={settings.path}
        title={t(view.labelKey)}
        params={{ locale }}
        activeProps={{ "aria-current": "page" }}
        onClick={closeMobile}
      >
        <ShellNavIcon icon={webRouteIcons[settings.icon]} />
        {t(view.labelKey)}
        <LocalizedRouteIndicators presentation={view} />
      </Link>
    </ShellNavGroup>
  );
}

export function LibraryAccount({ locale }: { locale: string }) {
  const { closeMobile } = useShellKit();
  const t = useTranslations();
  return (
    <ShellNavLink>
      <a href={authAccountHref(locale)} onClick={closeMobile}>
        {t(urlRegistry.auth.account.labelKey)}
      </a>
    </ShellNavLink>
  );
}

export function useLibraryRouteTitle(pathname: string) {
  const t = useTranslations();
  const locale = pathname.split("/")[1] ?? "";
  const route =
    [urlRegistry.web.overview, urlRegistry.web.settings].find((item) =>
      isRoutePath(pathname, routeHref(item, { locale })),
    ) ?? urlRegistry.web.library;
  const presentation = useRoutePresentation(routeIdOf("web", route), "breadcrumb");
  return t(presentation.titleKey);
}
