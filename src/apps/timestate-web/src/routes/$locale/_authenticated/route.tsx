import type { SupportedLocale } from "@timestate/feature-intl";
import type { UploadSheetLabels } from "@timestate/module-upload/sheet";
import type { RouterContext } from "@/router-context";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Outlet,
  redirect,
  useLocation,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import {
  createElement,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslations } from "use-intl";

import { invalidateDomains } from "@timestate/feature-query-kit";
import {
  ApplicationShell,
  SettingsDialogProvider,
  UiActionProvider,
  UiCommandPalette,
  useSettingsDialog,
  useUiActionBinding,
} from "@timestate/feature-shell-kit";
import { UploaderProvider, useUploaderKit } from "@timestate/feature-uploader-kit/provider";
import { UploaderQueueProvider } from "@timestate/feature-uploader-kit/queue-provider";
import {
  committedRoutePathname,
  RegistryBreadcrumbs,
  UrlPresentationProvider,
} from "@timestate/feature-url-registry";
import { useAccountMenuIdentity, useAuthSignOut } from "@timestate/module-auth/client";
import {
  createImportWorkflowAdapter,
  importFileLimits,
  importGet,
} from "@timestate/module-upload/client";
import { absoluteAppHref, createAppBackNavigation } from "@timestate/packages-config/auth-redirect";
import { financeText, routeHref, urlRegistry } from "@timestate/packages-config/url-registry";

import { env } from "@/env";
import {
  authScope,
  authSessionQueryKey,
  authSessionQueryOptions,
  clearAuthCache,
} from "@/lib/auth-query";
import { BrowserAppearanceProvider, useBrowserAppearance } from "@/lib/browser-appearance";
import { financeHref, resolveFinancePage, useFinanceCatalog } from "@/lib/finance-catalog";
import {
  LibraryFooterNavigation,
  LibraryNavigation,
  sectionIcons,
  useLibraryRouteTitle,
} from "@/lib/library-navigation";
import { LocaleSwitcher } from "@/lib/locale-switcher";
import { buildNavigationCommands } from "@/lib/navigation-commands";
import { NotificationBell } from "@/lib/notification-bell";
import { SettingsDialogHost } from "@/lib/settings-dialog-host";
import { useUploadQueueFeedback, useUploadQueueLabels } from "@/lib/upload-queue-labels";

const LazyUploadSheet = lazy(() =>
  import("@timestate/module-upload/sheet").then((module) => ({
    default: module.UploadSheetController,
  })),
);

export const Route = createFileRoute("/$locale/_authenticated")({
  beforeLoad: async ({ context, params, location }) => {
    const { queryClient } = context as RouterContext;
    const locale = params.locale as SupportedLocale;
    const session = await queryClient.fetchQuery(authSessionQueryOptions(locale));
    if (!session)
      throw redirect({
        to: urlRegistry.web.signIn.path,
        params: { locale },
        search: { returnTo: new URL(location.href, env.VITE_WEB_ORIGIN).href },
        replace: true,
      });
    return { session };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { session } = Route.useRouteContext();
  const actorKey = `${session.id}:${[...session.roles].sort().join(",")}`;
  const { locale } = Route.useParams();
  const queryClient = useQueryClient();
  const routeKey = useRouterState({ select: committedRoutePathname });
  const onUploadFeedback = useUploadQueueFeedback();
  const adapter = useMemo(() => {
    const scope = authScope(locale as SupportedLocale, session.id);
    return createImportWorkflowAdapter(scope, (inboxChanged) => {
      void invalidateDomains(queryClient, scope, [
        "upload",
        "file",
        "folder",
        "metadata",
        ...(inboxChanged ? ["notifications"] : []),
        "activity",
        "stats",
      ]);
    });
  }, [locale, session.id, queryClient]);
  return (
    <UrlPresentationProvider actorKey={actorKey}>
      <UploaderProvider key={`${actorKey}:${locale}`}>
        <UploaderQueueProvider
          adapter={adapter}
          recoveryScope={session.id}
          onFeedback={onUploadFeedback}
          limits={{
            maxFiles: importFileLimits.maxFiles,
            maxBytesPerFile: importFileLimits.maxFileBytes,
            accept: importFileLimits.accept,
          }}
        >
          <BrowserAppearanceProvider actorId={session.id}>
            <SettingsDialogProvider>
              <UiActionProvider
                context={{
                  actorKey,
                  routeKey,
                  permissions: session.roles.some((role) => role === "user" || role === "admin")
                    ? ["ui.upload.open"]
                    : [],
                }}
              >
                <AuthenticatedShell />
              </UiActionProvider>
            </SettingsDialogProvider>
          </BrowserAppearanceProvider>
        </UploaderQueueProvider>
      </UploaderProvider>
    </UrlPresentationProvider>
  );
}

function AuthenticatedShell() {
  const { appearance, updateAppearance } = useBrowserAppearance();
  const common = useTranslations("Common");
  const t = useTranslations();
  const commandLabels = useTranslations("Shell.commands");
  const labels = useTranslations("Shell");
  const nav = useTranslations("Web.nav");
  const actions = useTranslations("Web.actions");
  const sheetCopy = useTranslations("Web.uploadSheet");
  const queueLabels = useUploadQueueLabels();
  const { locale } = Route.useParams();
  const supportedLocale = locale as SupportedLocale;
  const queryClient = useQueryClient();
  const location = useLocation();
  const committedPath = useRouterState({ select: committedRoutePathname });
  const navigate = useNavigate();
  const { session } = Route.useRouteContext();
  const openSettings = useSettingsDialog((state) => state.openSettings);
  const catalog = useFinanceCatalog();
  const finance = catalog.data?.domains ?? [];
  const financePage = resolveFinancePage(committedPath, finance);
  const title = useLibraryRouteTitle(
    committedPath,
    financePage
      ? financeText((financePage.category ?? financePage.domain).label, locale)
      : undefined,
  );
  const catalogItems = financePage
    ? [
        {
          id: financePage.domain.id,
          label: financeText(financePage.domain.label, locale),
          ...(financePage.category ? { href: financeHref(locale, financePage.domain) } : {}),
          children: financePage.domain.categories.map((category) => ({
            id: category.id,
            label: financeText(category.label, locale),
            href: financeHref(locale, financePage.domain, category),
            active: category.id === financePage.category?.id,
          })),
        },
        ...(financePage.category
          ? [
              {
                id: financePage.category.id,
                label: financeText(financePage.category.label, locale),
              },
            ]
          : []),
      ]
    : undefined;
  const canUpload = session.roles.includes("user") || session.roles.includes("admin");
  const { visibility, open: openSheet } = useUploaderKit();
  useUiActionBinding({
    id: "ui.upload.open",
    label: actions("upload"),
    keywords: ["upload", "import"],
    scope: "global",
    exposure: "searchable",
    permission: "ui.upload.open",
    run: () => openSheet(),
  });
  const invokeAccount = useUiActionBinding({
    id: "ui.account.profile",
    label: nav("account"),
    keywords: ["profile", "settings"],
    scope: "global",
    exposure: "searchable",
    run: () => openSettings("profile"),
  });
  const navigationContext = { locale: supportedLocale, roles: session.roles, finance };
  const navigationContextRef = useRef(navigationContext);
  useLayoutEffect(() => {
    navigationContextRef.current = navigationContext;
  }, [navigationContext]);
  const commandNavigation = buildNavigationCommands(
    navigationContext,
    () => navigationContextRef.current,
    (key) => t(key),
    (href) => navigate({ href }),
    (icon) =>
      icon in sectionIcons
        ? createElement(sectionIcons[icon as keyof typeof sectionIcons], { "aria-hidden": true })
        : null,
  );
  const [uploaderActivated, setUploaderActivated] = useState(false);
  useEffect(() => {
    if (visibility !== "closed") setUploaderActivated(true);
  }, [visibility]);
  const legacyOpen = new URLSearchParams(location.searchStr).get("upload") === "1";
  const consumedLegacy = useRef<string | null>(null);
  useEffect(() => {
    if (!legacyOpen || consumedLegacy.current === location.href) return;
    consumedLegacy.current = location.href;
    if (canUpload) openSheet();
    const next = new URL(location.href, env.VITE_WEB_ORIGIN);
    next.searchParams.delete("upload");
    void navigate({ href: `${next.pathname}${next.search}${next.hash}`, replace: true });
  }, [legacyOpen, location.href, canUpload, openSheet, navigate]);
  const uploadLabels: UploadSheetLabels = {
    title: sheetCopy("title"),
    description: sheetCopy("description"),
    close: sheetCopy("close"),
    idle: sheetCopy("idle"),
    minimize: sheetCopy("minimize"),
    restore: sheetCopy("restore"),
    progress: sheetCopy("progress"),
    step: (current, total) => sheetCopy("step", { current, total }),
    draft: (count) => sheetCopy("draft", { count }),
    queue: queueLabels,
  };
  const scope = authScope(supportedLocale);
  const openImportHistory = (batchId: string) =>
    void navigate({
      to: urlRegistry.web.historyDetail.path,
      params: { locale, uploadId: batchId },
    });
  const openImportedFiles = (batchId: string) => {
    void importGet
      .call(authScope(supportedLocale, session.id), {
        query: {},
        params: { id: batchId },
        body: {},
      })
      .then(
        (batch) => {
          const stored = batch.items.filter(
            (item) => item.fileId && item.uploadStatus === "completed",
          );
          if (!stored.length) {
            openImportHistory(batchId);
            return;
          }
          const folders = new Set(stored.map((item) => item.folderId ?? null));
          if (folders.size !== 1) {
            openImportHistory(batchId);
            return;
          }
          const folderId = stored[0]?.folderId;
          void navigate({
            to: urlRegistry.web.library.path,
            params: { locale },
            search: { ...(folderId ? { folderId } : {}) },
          });
        },
        () => openImportHistory(batchId),
      );
  };
  const accountIdentity = useAccountMenuIdentity(authScope(supportedLocale, session.id));
  const sessionQuery = useQuery(authSessionQueryOptions(supportedLocale));
  const signingOut = useAuthSignOut(scope);
  const signOutIntent = useRef(false);
  useEffect(() => {
    if (sessionQuery.isSuccess && !sessionQuery.data && !signOutIntent.current) {
      void navigate({
        to: urlRegistry.web.signIn.path,
        params: { locale },
        search: { returnTo: new URL(location.href, env.VITE_WEB_ORIGIN).href },
        replace: true,
      });
    }
  }, [sessionQuery.isSuccess, sessionQuery.data, location.href, locale]);
  async function signOut() {
    if (signOutIntent.current) return;
    signOutIntent.current = true;
    try {
      await signingOut.mutateAsync({ query: {}, params: {}, body: {} });
      await clearAuthCache(queryClient, scope);
      queryClient.setQueryData(authSessionQueryKey(supportedLocale), null);
      await navigate({
        to: urlRegistry.web.signIn.path,
        params: { locale },
        search: {},
        replace: true,
      });
    } catch (error) {
      signOutIntent.current = false;
      throw error;
    }
  }
  return (
    <>
      <ApplicationShell
        sidebarOpen={appearance.sidebarOpen}
        onSidebarOpenChange={(sidebarOpen) => updateAppearance({ sidebarOpen })}
        brand={common("appName")}
        brandVersion={import.meta.env.VITE_TIMESTATE_VERSION}
        title={title}
        headerActions={
          <>
            <UiCommandPalette
              navigation={commandNavigation}
              labels={{
                title: commandLabels("title"),
                description: commandLabels("description"),
                placeholder: commandLabels("placeholder"),
                navigation: commandLabels("navigation"),
                actions: commandLabels("actions"),
                empty: commandLabels("empty"),
                cancel: common("cancel"),
                confirm: commandLabels("confirm"),
                failed: commandLabels("failed"),
                unavailable: commandLabels("unavailable"),
                trigger: commandLabels("trigger"),
                all: commandLabels("all"),
                keyboardHint: commandLabels("keyboardHint"),
              }}
            />
            <LocaleSwitcher locale={supportedLocale} actorId={session.id} />
            <NotificationBell locale={supportedLocale} actorId={session.id} />
          </>
        }
        backNavigation={{
          ...createAppBackNavigation(
            "web",
            {
              webOrigin: env.VITE_WEB_ORIGIN,
            },
            absoluteAppHref(
              "web",
              routeHref(urlRegistry.web.overview, { locale }),
              env.VITE_WEB_ORIGIN,
            ),
          ),
          onLocalFallback: (href) => {
            const url = new URL(href);
            void navigate({ href: url.pathname + url.search + url.hash, replace: true });
          },
        }}
        breadcrumbs={
          <RegistryBreadcrumbs
            roles={session.roles}
            app="web"
            pathname={committedPath}
            fallbackLabel={title}
            catalogItems={catalogItems}
            onNavigate={(href) => void navigate({ href })}
          />
        }
        direction={locale === "ur-IN" ? "rtl" : "ltr"}
        labels={{
          navigation: labels("navigation"),
          toggleNavigation: labels("toggleNavigation"),
          collapseNavigation: labels("collapseNavigation"),
          expandNavigation: labels("expandNavigation"),
          goBack: labels("goBack"),
          goForward: labels("goForward"),
          toggleTheme: labels("toggleTheme"),
          lightTheme: labels("lightTheme"),
          darkTheme: labels("darkTheme"),
          systemTheme: labels("systemTheme"),
          actions: labels("headerActions"),
          themeError: labels("themeError"),
          account: nav("account"),
          accountMenu: labels("accountMenu"),
          signOutError: labels("signOutError"),
          signOut: labels("signOut"),
          signingOut: labels("signingOut"),
          loadingNavigation: labels("loadingNavigation"),
        }}
        navigation={<LibraryNavigation locale={locale} />}
        navigationFooter={<LibraryFooterNavigation />}
        account={{
          onNavigate: () => {
            void invokeAccount().catch(() => undefined);
          },
          identity: accountIdentity,
        }}
        signOutConfirmation={{
          title: commandLabels("signOutTitle"),
          description: commandLabels("signOutDescription"),
          cancelLabel: common("cancel"),
          confirmLabel: labels("signOut"),
        }}
        signingOut={signingOut.isPending}
        onSignOut={signOut}
      >
        <Outlet />
      </ApplicationShell>
      <SettingsDialogHost locale={locale} session={session} />
      {canUpload && (uploaderActivated || visibility !== "closed") && (
        <Suspense fallback={null}>
          <LazyUploadSheet
            labels={uploadLabels}
            direction={locale === "ur-IN" ? "rtl" : "ltr"}
            onViewFiles={openImportedFiles}
            onViewImportHistory={openImportHistory}
          />
        </Suspense>
      )}
    </>
  );
}
