import type { ReactNode } from "react";

import {
  type FinanceDomain,
  financeText,
  type RouteIcon,
  routeHref,
  searchableRoutes,
} from "@timestate/packages-config/url-registry";

import { financeHref } from "@/lib/finance-catalog";

type NavigationContext = {
  locale: string;
  roles: readonly string[];
  finance?: readonly FinanceDomain[];
};
/** The host supplies current authenticated role/locale state and its existing guarded router. */
export function buildNavigationCommands(
  context: NavigationContext,
  getCurrentContext: () => NavigationContext,
  translate: (key: string) => string,
  navigate: (href: string) => void | Promise<void>,
  icon?: (value: RouteIcon) => ReactNode,
) {
  const staticCommands = searchableRoutes("web", context.roles).flatMap(({ id, route }) => {
    if (context.finance && route.group === "web.finance") return [];
    // Dynamic file, folder and upload identifiers must not be indexed or guessed.
    if (route.path.replace("$locale", "").includes("$")) return [];
    return [
      {
        id,
        label: translate(route.labelKey),
        ...(route.descriptionKey ? { description: translate(route.descriptionKey) } : {}),
        ...(route.icon && icon ? { icon: icon(route.icon) } : {}),
        keywords: route.searchAliases ?? [],
        run: () => {
          const current = getCurrentContext();
          const candidate = searchableRoutes("web", current.roles).find((item) => item.id === id);
          if (!candidate || candidate.route.path.replace("$locale", "").includes("$"))
            throw new Error("Navigation unavailable");
          return navigate(routeHref(candidate.route, { locale: current.locale }));
        },
      },
    ];
  });
  const finance = context.roles.length
    ? (context.finance ?? []).flatMap((domain) =>
        domain.categories.map((category) => ({
          id: `finance:${category.id}`,
          label: financeText(category.label, context.locale),
          description: financeText(category.description, context.locale),
          ...(icon ? { icon: icon(category.icon) } : {}),
          keywords: [financeText(domain.label, context.locale)],
          run: () => {
            const current = getCurrentContext();
            const active = current.roles.length
              ? current.finance?.find((item) => item.id === domain.id)
              : undefined;
            const child = active?.categories.find((item) => item.id === category.id);
            if (!(active && child)) throw new Error("Navigation unavailable");
            return navigate(financeHref(current.locale, active, child));
          },
        })),
      )
    : [];
  return [...staticCommands, ...finance];
}
