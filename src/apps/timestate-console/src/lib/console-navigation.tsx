import { Link } from "@tanstack/react-router";
import {
  ActivityIcon,
  ClipboardListIcon,
  LayoutDashboardIcon,
  ShieldIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { useTranslations } from "use-intl";

import { ShellNavGroup, ShellNavIcon, useShellKit } from "@timestate/feature-shell-kit";
import {
  LocalizedRouteIndicators,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import {
  matchUrlRoute,
  routeIdOf,
  urlNavigation,
  urlNavigationGroups,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

const routes = urlRegistry.console;
type ConsoleRoute = (typeof routes)[keyof typeof routes];
type SidebarRoute = Extract<ConsoleRoute, { sidebar: true }>;
const sidebarIcons = {
  "layout-dashboard": LayoutDashboardIcon,
  users: UsersIcon,
  shield: ShieldIcon,
  user: UserIcon,
  "clipboard-list": ClipboardListIcon,
  activity: ActivityIcon,
} as const satisfies Record<SidebarRoute["icon"], typeof LayoutDashboardIcon>;

const navigationGroups = [
  { ...urlNavigationGroups["console.main"], items: urlNavigation.console.main },
  { ...urlNavigationGroups["console.management"], items: urlNavigation.console.management },
  { ...urlNavigationGroups["console.system"], items: urlNavigation.console.system },
] as const;
export function useConsoleRouteTitle(pathname: string) {
  const t = useTranslations();
  const match = matchUrlRoute("console", pathname);
  const presentation = useRoutePresentation(match?.id ?? "console.dashboard", "breadcrumb");
  return t(match ? presentation.titleKey : "Console.brand");
}

export function ConsoleNavigation() {
  const { closeMobile } = useShellKit();
  const t = useTranslations();
  const views = useRoutePresentationList(
    navigationGroups.flatMap((group) => group.items.map((route) => routeIdOf("console", route))),
    "sidebar",
  );
  return (
    <>
      {navigationGroups.map(({ labelKey, items }) => (
        <ShellNavGroup key={labelKey} label={t(labelKey)}>
          {items.map((route) => {
            const view = views.find((item) => item.route.path === route.path);
            return (
              <Link
                key={route.path}
                to={route.path}
                title={t(view?.labelKey ?? route.labelKey)}
                activeOptions={{ exact: route.path === routes.dashboard.path }}
                activeProps={{ "aria-current": "page" }}
                onClick={closeMobile}
              >
                <ShellNavIcon icon={sidebarIcons[route.icon]} />
                <span className="shell-nav-label">{t(view?.labelKey ?? route.labelKey)}</span>
                {view && <LocalizedRouteIndicators presentation={view} />}
              </Link>
            );
          })}
        </ShellNavGroup>
      ))}
    </>
  );
}
