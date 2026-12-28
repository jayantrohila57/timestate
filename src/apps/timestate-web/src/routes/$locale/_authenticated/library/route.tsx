import type { SupportedLocale } from "@timestate/feature-intl";
import type { QueryScope } from "@timestate/feature-query-kit";
import type { UploadSheetLabels } from "@timestate/module-upload/sheet";

import { createFileRoute, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { lazy, useEffect, useRef } from "react";
import { useTranslations } from "use-intl";
import { z } from "zod";

import { defaultDisplayPreferences } from "@timestate/feature-intl";
import { createSheetManager } from "@timestate/feature-sheet-manager";
import { SectionTabs } from "@timestate/feature-shell-kit";
import {
  LocalizedRouteIndicators,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import { UploadHeaderAction } from "@timestate/module-upload/trigger";
import {
  isRoutePath,
  routeHref,
  routeIdOf,
  urlNavigation,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

import { env } from "@/env";
import { webRouteIcons } from "@/lib/library-navigation";

const sheets = createSheetManager<{ upload: { folderId?: string | undefined } }>();
const LazyUploadSheet = lazy(() =>
  import("@timestate/module-upload/sheet").then((module) => ({
    default: module.UploadSheetController,
  })),
);

export const Route = createFileRoute("/$locale/_authenticated/library")({
  component: LibrarySection,
});

function LibrarySection() {
  const { session } = Route.useRouteContext();
  return (
    <sheets.Provider key={session.id}>
      <LibrarySectionContent />
    </sheets.Provider>
  );
}

function LibrarySectionContent() {
  const { locale } = Route.useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const t = useTranslations();
  const sheetCopy = useTranslations("Web.uploadSheet");
  const actions = useTranslations("Web.actions");
  const { session } = Route.useRouteContext();
  const canUpload = session.roles.includes("user") || session.roles.includes("admin");
  const folder = z.uuid().safeParse(new URLSearchParams(location.searchStr).get("folderId"));
  const folderId = folder.success ? folder.data : undefined;
  const openSheet = sheets.useManager((state) => state.open);
  const uploadOpen = sheets.useManager((state) => state.active?.id === "upload");
  const legacyOpen = new URLSearchParams(location.searchStr).get("upload") === "1";
  const consumedLegacy = useRef<string | null>(null);
  useEffect(() => {
    if (!legacyOpen || consumedLegacy.current === location.href) return;
    consumedLegacy.current = location.href;
    if (canUpload) openSheet("upload", { folderId });
    const next = new URL(location.href, env.VITE_WEB_ORIGIN);
    next.searchParams.delete("upload");
    void navigate({ href: `${next.pathname}${next.search}${next.hash}`, replace: true });
  }, [legacyOpen, location.href, canUpload, folderId, openSheet, navigate]);

  const scope: QueryScope = {
    actorId: session.id,
    preferences: defaultDisplayPreferences(locale as SupportedLocale),
    config: { apiOrigin: env.VITE_API_ORIGIN },
  };
  const labels: UploadSheetLabels = {
    title: sheetCopy("title"),
    description: sheetCopy("description"),
    close: sheetCopy("close"),
  };
  const library = urlRegistry.web.library;
  const parentView = useRoutePresentation("web.library", "breadcrumb");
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
    [...items].reverse().find((item) => isRoutePath(location.pathname, item.href, true))?.value ??
    library.path;
  return (
    <>
      <SectionTabs
        label={t(parentView.titleKey)}
        title={t(parentView.titleKey)}
        description={t(parentView.descriptionKey ?? library.descriptionKey)}
        items={items}
        active={active}
        actions={
          canUpload ? (
            <UploadHeaderAction
              label={actions("upload")}
              open={uploadOpen}
              onOpen={() => {
                openSheet("upload", { folderId });
              }}
            />
          ) : undefined
        }
        onNavigate={(href) => {
          void navigate({ href });
        }}
      >
        <Outlet />
      </SectionTabs>
      <sheets.Host
        loadingTitle={labels.title}
        loadingDescription={labels.description}
        render={(entry, controls) => (
          <LazyUploadSheet
            scope={scope}
            labels={labels}
            folderId={entry.payload.folderId}
            {...controls}
          />
        )}
      />
    </>
  );
}
