import type { BreadcrumbEntry } from "@timestate/feature-breadcrumbs-kit";
import type { RouteBadge, RouteIcon, UrlApp } from "@timestate/packages-config/url-registry";

import {
  ActivityIcon,
  AppWindowIcon,
  ArrowLeftRightIcon,
  BanknoteIcon,
  BellIcon,
  Building2Icon,
  CalendarClockIcon,
  CarIcon,
  ChartCandlestickIcon,
  ChartLineIcon,
  ChartNoAxesCombinedIcon,
  ChartPieIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  CoinsIcon,
  CreditCardIcon,
  DatabaseIcon,
  HeartPulseIcon,
  HistoryIcon,
  HouseIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  LockKeyholeIcon,
  LogInIcon,
  LuggageIcon,
  PiggyBankIcon,
  PlugIcon,
  Settings2Icon,
  ShieldCheckIcon,
  ShieldIcon,
  SmartphoneIcon,
  Trash2Icon,
  UserCircleIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
  WalletCardsIcon,
  WalletIcon,
} from "lucide-react";
import { useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "use-intl";

import { BreadcrumbTrail } from "@timestate/feature-breadcrumbs-kit";
import {
  normalizeUrlLocale,
  routeBreadcrumbTrail,
  routeEntries,
  routeHref,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

import { useRoutePresentationList } from "./provider.js";

export type RegistryBreadcrumbsProps = {
  app: UrlApp;
  roles?: readonly string[];
  pathname: string;
  fallbackLabel: string;
  catalogItems?: readonly BreadcrumbEntry[] | undefined;
  onNavigate: (href: string) => void;
  basepath?: string;
  home?: { href: string; label: string; onNavigate?: (href: string) => void };
};

const icons = {
  activity: ActivityIcon,
  "app-window": AppWindowIcon,
  plug: PlugIcon,
  "arrow-left-right": ArrowLeftRightIcon,
  banknote: BanknoteIcon,
  "building-2": Building2Icon,
  bell: BellIcon,
  "calendar-clock": CalendarClockIcon,
  car: CarIcon,
  "chart-candlestick": ChartCandlestickIcon,
  "chart-line": ChartLineIcon,
  "chart-no-axes-combined": ChartNoAxesCombinedIcon,
  "chart-pie": ChartPieIcon,
  "clipboard-list": ClipboardListIcon,
  coins: CoinsIcon,
  "credit-card": CreditCardIcon,
  database: DatabaseIcon,
  "heart-pulse": HeartPulseIcon,
  history: HistoryIcon,
  house: HouseIcon,
  landmark: LandmarkIcon,
  "layout-dashboard": LayoutDashboardIcon,
  library: LibraryIcon,
  "lock-keyhole": LockKeyholeIcon,
  "log-in": LogInIcon,
  luggage: LuggageIcon,
  "piggy-bank": PiggyBankIcon,
  settings: Settings2Icon,
  "shield-check": ShieldCheckIcon,
  shield: ShieldIcon,
  smartphone: SmartphoneIcon,
  trash: Trash2Icon,
  "user-circle": UserCircleIcon,
  user: UserIcon,
  "user-plus": UserPlusIcon,
  users: UsersIcon,
  "wallet-cards": WalletCardsIcon,
  wallet: WalletIcon,
} satisfies Record<RouteIcon, typeof ActivityIcon>;

function badgeVariant(
  badge: Readonly<RouteBadge>,
): NonNullable<NonNullable<BreadcrumbEntry["badge"]>["variant"]> {
  if (badge.tone === "danger") return "destructive";
  if (badge.variant === "outline") return "outline";
  if (badge.variant === "solid") return "default";
  return "secondary";
}

function safeTrail(app: UrlApp, pathname: string) {
  try {
    return routeBreadcrumbTrail(app, pathname);
  } catch {
    return [];
  }
}

function homeHref(app: UrlApp, locale: string) {
  switch (app) {
    case "web":
      return routeHref(urlRegistry.web.overview, { locale });
  }
}

const compactBreadcrumbQuery = "(max-width: 639px)";
function subscribeCompactBreadcrumb(callback: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(compactBreadcrumbQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function compactBreadcrumbSnapshot() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(compactBreadcrumbQuery).matches
  );
}

/** Project canonical ancestors and actor-scoped presentation without exposing path parameters. */
export function RegistryBreadcrumbs({
  app,
  roles = [],
  pathname,
  fallbackLabel,
  catalogItems,
  onNavigate,
  basepath = "/",
  home,
}: RegistryBreadcrumbsProps) {
  const mountedHref = (href: string) =>
    app !== "web" && basepath === `/${app}` ? `${basepath}${href}` : href;
  const t = useTranslations();
  const compact = useSyncExternalStore(
    subscribeCompactBreadcrumb,
    compactBreadcrumbSnapshot,
    () => false,
  );
  const locale = normalizeUrlLocale(useLocale());
  const trail = safeTrail(app, pathname);
  const views = useRoutePresentationList(
    trail.map(({ id }) => id),
    "breadcrumb",
  );

  const childEntries = routeEntries(app).filter(
    ({ route }) =>
      Boolean(route.parent && (route.sidebar || route.tab)) &&
      (route.access === "public" || roles.length > 0) &&
      (route.access !== "admin" || roles.includes("admin")) &&
      (!route.roles || route.roles.some((role) => roles.includes(role))) &&
      !route.path.replace("$locale", "").includes("$"),
  );
  const childViews = useRoutePresentationList(
    childEntries.map(({ id }) => id),
    "breadcrumb",
  );

  const items: BreadcrumbEntry[] = trail.map(({ id, route, href }, index) => {
    const view = views[index];
    const count = view?.count;
    const badge = view?.badge;
    const destinationLabel = t(view?.labelKey ?? route.labelKey);
    const ancestorLabel =
      index < trail.length - 1 && route.ancestorLabelKey ? t(route.ancestorLabelKey) : undefined;
    const breadcrumbLabel = ancestorLabel ?? destinationLabel;
    const children = childEntries.flatMap((entry, childIndex) => {
      if (entry.route.parent !== id) return [];
      const Icon = entry.route.icon ? icons[entry.route.icon] : undefined;
      const childHref = routeHref(entry.route, { locale });
      return [
        {
          id: entry.id,
          label: t(childViews[childIndex]?.labelKey ?? entry.route.labelKey),
          href: mountedHref(childHref),
          active: trail.some(({ id }) => id === entry.id),
          ...(Icon ? { icon: <Icon /> } : {}),
        },
      ];
    });
    return {
      id,
      ...(children.length
        ? {
            children,
            childrenLabel: t("Shell.breadcrumbChildren", {
              label: breadcrumbLabel,
            }),
          }
        : {}),
      label: breadcrumbLabel,
      ...(ancestorLabel ? { parentLinkLabel: destinationLabel } : {}),
      ...(index < trail.length - 1 && !route.sidebarDisclosure ? { href: mountedHref(href) } : {}),
      ...(count !== undefined
        ? {
            count,
            ...(view?.countLabelKey ? { countLabel: t(view.countLabelKey, { count }) } : {}),
          }
        : {}),
      ...(badge
        ? {
            badge: {
              label: t(badge.labelKey),
              variant: badgeVariant(badge),
            },
          }
        : {}),
    };
  });

  return (
    <BreadcrumbTrail
      home={home ?? { href: mountedHref(homeHref(app, locale)), label: t("Shell.breadcrumbHome") }}
      label={t("Shell.breadcrumbLabel")}
      overflowLabel={t("Shell.breadcrumbOverflow")}
      maxVisible={compact ? 3 : 4}
      separator={<ChevronRightIcon aria-hidden="true" className="size-3.5 rtl:rotate-180" />}
      items={
        catalogItems ?? (items.length > 0 ? items : [{ id: "fallback", label: fallbackLabel }])
      }
      onNavigate={(href) => {
        if (home?.href === href) {
          if (home.onNavigate) home.onNavigate(href);
          else window.location.assign(href);
        } else onNavigate(href);
      }}
    />
  );
}
