import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { UploadIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { SectionTabs, useUiActionRegistry } from "@timestate/feature-shell-kit";
import { useUploaderKit } from "@timestate/feature-uploader-kit/provider";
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
import { Button } from "@timestate/packages-ui/components/button";

import { sectionIcons, webRouteIcons } from "@/lib/library-navigation";

export const Route = createFileRoute("/$locale/_authenticated/library")({
  component: LibrarySection,
});

export function ResourcesUploadAction() {
  const t = useTranslations();
  const registry = useUiActionRegistry();
  const upload = registry.get("ui.upload.open");
  const { visibility } = useUploaderKit();
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="h-7 gap-1.5 px-2 text-xs sm:h-7"
      aria-haspopup="dialog"
      aria-expanded={visibility === "open"}
      aria-busy={upload?.pending}
      disabled={!upload?.enabled}
      onClick={() => void registry.request("ui.upload.open")}
    >
      <UploadIcon aria-hidden className="size-4" />
      {t("Web.actions.upload")}
    </Button>
  );
}

function LibrarySection() {
  const { locale } = Route.useParams();
  const pathname = useRouterState({ select: committedRoutePathname });
  const navigate = useNavigate();
  const t = useTranslations();
  const resources = urlNavigationGroups["web.resources"];
  const resourcesLabel = t(resources.labelKey);
  const { session } = Route.useRouteContext();
  const canUpload = session.roles.includes("user") || session.roles.includes("admin");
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
        title={t(resources.titleKey ?? resources.labelKey)}
        description={t(resources.descriptionKey)}
        icon={sectionIcons[resources.icon]}
        actions={canUpload ? <ResourcesUploadAction /> : undefined}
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
