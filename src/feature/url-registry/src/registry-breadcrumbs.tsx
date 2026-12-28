import type { BreadcrumbEntry } from "@timestate/feature-breadcrumbs-kit";
import type { RouteBadge, UrlApp } from "@timestate/packages-config/url-registry";

import { ChevronRightIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "use-intl";

import { BreadcrumbTrail } from "@timestate/feature-breadcrumbs-kit";
import {
  normalizeUrlLocale,
  routeBreadcrumbTrail,
  routeHref,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

import { useRoutePresentationList } from "./provider.js";

export type RegistryBreadcrumbsProps = {
  app: UrlApp;
  pathname: string;
  fallbackLabel: string;
  onNavigate: (href: string) => void;
  basepath?: string;
  home?: { href: string; label: string; onNavigate?: (href: string) => void };
};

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
    case "auth":
      return routeHref(urlRegistry.auth.account, { locale });
    case "console":
      return routeHref(urlRegistry.console.dashboard, {});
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
  pathname,
  fallbackLabel,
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

  const items: BreadcrumbEntry[] = trail.map(({ id, route, href }, index) => {
    const view = views[index];
    const count = view?.count;
    const badge = view?.badge;
    return {
      id,
      label: t(view?.labelKey ?? route.labelKey),
      ...(index < trail.length - 1 ? { href: mountedHref(href) } : {}),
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
      items={items.length > 0 ? items : [{ id: "fallback", label: fallbackLabel }]}
      onNavigate={(href) => {
        if (home?.href === href) {
          if (home.onNavigate) home.onNavigate(href);
          else window.location.assign(href);
        } else onNavigate(href);
      }}
    />
  );
}
