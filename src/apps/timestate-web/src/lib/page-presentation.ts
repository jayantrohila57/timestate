import type { RouteId } from "@timestate/packages-config/url-registry";

import { useTranslations } from "use-intl";

import { useRoutePresentation } from "@timestate/feature-url-registry";
import { matchUrlRoute } from "@timestate/packages-config/url-registry";

/** Localized, actor-scoped static route metadata; never resolve document names or IDs into titles. */
export function usePagePresentation(id: RouteId) {
  const t = useTranslations();
  const view = useRoutePresentation(id, "breadcrumb");
  return {
    id: view.id,
    title: t(view.titleKey),
    description: view.descriptionKey ? t(view.descriptionKey) : undefined,
    icon: view.route.icon,
  };
}

export function useCurrentPagePresentation(pathname: string, fallback: RouteId) {
  return usePagePresentation(matchUrlRoute("web", pathname)?.id ?? fallback);
}
