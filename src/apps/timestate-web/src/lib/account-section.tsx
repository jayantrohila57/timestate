import type { RouteDefinition, RouteIcon } from "@timestate/packages-config/url-registry";
import type { ReactNode } from "react";

import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ActivityIcon,
  AppWindowIcon,
  BellIcon,
  CalendarClockIcon,
  ChartLineIcon,
  ClipboardListIcon,
  CoinsIcon,
  DatabaseIcon,
  HouseIcon,
  LayoutDashboardIcon,
  LockKeyholeIcon,
  PlugIcon,
  Settings2Icon,
  ShieldCheckIcon,
  ShieldIcon,
  SmartphoneIcon,
  TrashIcon,
  UserCircleIcon,
} from "lucide-react";
import { useTranslations } from "use-intl";

import { SectionTabs } from "@timestate/feature-shell-kit";
import {
  committedRoutePathname,
  LocalizedRouteIndicators,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import { isRoutePath, routeHref, routeIdOf } from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";

export const accountRouteIcons = {
  "layout-dashboard": LayoutDashboardIcon,
  "user-circle": UserCircleIcon,
  activity: ActivityIcon,
  bell: BellIcon,
  "shield-check": ShieldCheckIcon,
  smartphone: SmartphoneIcon,
  "lock-keyhole": LockKeyholeIcon,
  shield: ShieldIcon,
  settings: Settings2Icon,
  "calendar-clock": CalendarClockIcon,
  house: HouseIcon,
  coins: CoinsIcon,
  "chart-line": ChartLineIcon,
  "clipboard-list": ClipboardListIcon,
  database: DatabaseIcon,
  trash: TrashIcon,
  plug: PlugIcon,
  "app-window": AppWindowIcon,
} satisfies Partial<Record<RouteIcon, typeof UserCircleIcon>>;
export function WebAccountSection({
  parent,
  routes,
  locale,
  personal = false,
  exactParent = false,
  children,
}: {
  parent: RouteDefinition;
  routes: readonly RouteDefinition[];
  locale: string;
  personal?: boolean;
  exactParent?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations(),
    pathname = useRouterState({ select: committedRoutePathname }),
    navigate = useNavigate();
  const parentView = useRoutePresentation(routeIdOf("web", parent), "breadcrumb");
  const views = useRoutePresentationList(
    routes.map((route) => routeIdOf("web", route)),
    "tab",
  );
  const items = routes.map((route, index) => {
    const view = views[index];
    const internalHref = routeHref(route, { locale });
    const icon = route.icon
      ? accountRouteIcons[route.icon as keyof typeof accountRouteIcons]
      : undefined;
    return {
      value: route.path,
      label: t(view?.labelKey ?? route.labelKey),
      href: internalHref,
      internalHref,
      ...(icon ? { icon } : {}),
      indicators: view ? <LocalizedRouteIndicators presentation={view} /> : undefined,
    };
  });
  const active =
    [...items].reverse().find((item) => isRoutePath(pathname, item.internalHref, true))?.value ??
    "";
  const title = personal ? t("AuthSections.personal") : t(parentView.titleKey);
  return (
    <SectionTabs
      sectionPath={routeHref(parent, { locale })}
      sectionMembers={items.flatMap((item) => [
        { path: item.internalHref, exact: (personal || exactParent) && item.value === parent.path },
        { path: item.href, exact: (personal || exactParent) && item.value === parent.path },
      ])}
      label={title}
      title={title}
      description={
        personal
          ? t("AuthSections.personalDescription")
          : t(parentView.descriptionKey ?? parent.titleKey)
      }
      items={items}
      active={active}
      onNavigate={(href) => void navigate({ href })}
    >
      {children}
    </SectionTabs>
  );
}

export function SettingsFamily({
  routes,
  locale,
  children,
}: {
  routes: readonly RouteDefinition[];
  locale: string;
  children: ReactNode;
}) {
  const t = useTranslations();
  const pathname = useRouterState({ select: committedRoutePathname });
  const navigate = useNavigate();
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <nav
        className="flex shrink-0 flex-wrap items-center gap-1"
        aria-label={t("Web.nav.settings")}
      >
        {routes.map((route) => {
          const href = routeHref(route, { locale });
          const active = isRoutePath(pathname, href, true);
          return (
            <Button
              key={route.path}
              size="sm"
              variant={active ? "secondary" : "ghost"}
              render={<a href={href} aria-current={active ? "page" : undefined} />}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                void navigate({ href });
              }}
            >
              {t(route.labelKey)}
            </Button>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
