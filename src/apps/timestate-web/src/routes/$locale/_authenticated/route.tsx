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
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import {
  ApplicationShell,
  SettingsDialogProvider,
  useSettingsDialog,
  useShellKit,
} from "@timestate/feature-shell-kit";
import { UploaderProvider, useUploaderKit } from "@timestate/feature-uploader-kit/provider";
import {
  committedRoutePathname,
  RegistryBreadcrumbs,
  UrlPresentationProvider,
} from "@timestate/feature-url-registry";
import { useAccountMenuIdentity, useAuthSignOut } from "@timestate/module-auth/client";
import { UploadSidebarAction } from "@timestate/module-upload/trigger";
import { absoluteAppHref, createAppBackNavigation } from "@timestate/packages-config/auth-redirect";
import { routeHref, urlRegistry } from "@timestate/packages-config/url-registry";

import { env } from "@/env";
import {
  authScope,
  authSessionQueryKey,
  authSessionQueryOptions,
  clearAuthCache,
} from "@/lib/auth-query";
import {
  LibraryFooterNavigation,
  LibraryNavigation,
  useLibraryRouteTitle,
} from "@/lib/library-navigation";
import { SettingsDialogHost } from "@/lib/settings-dialog-host";

const LazyUploadSheet = lazy(() =>
  import("@timestate/module-upload/sheet").then((module) => ({
    default: module.UploadSheetController,
  })),
);

function WebUploadAction({
  label,
  open,
  onOpen,
}: {
  label: string;
  open: boolean;
  onOpen: () => void;
}) {
  const { compact, open: sidebarOpen, closeMobile } = useShellKit();
  return (
    <UploadSidebarAction
      label={label}
      open={open}
      collapsed={!(compact || sidebarOpen)}
      onOpen={() => {
        closeMobile();
        onOpen();
      }}
    />
  );
}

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
  return (
    <UrlPresentationProvider actorKey={actorKey}>
      <UploaderProvider key={actorKey}>
        <SettingsDialogProvider>
          <AuthenticatedShell />
        </SettingsDialogProvider>
      </UploaderProvider>
    </UrlPresentationProvider>
  );
}

function AuthenticatedShell() {
  const common = useTranslations("Common");
  const labels = useTranslations("Shell");
  const nav = useTranslations("Web.nav");
  const actions = useTranslations("Web.actions");
  const sheetCopy = useTranslations("Web.uploadSheet");
  const { locale } = Route.useParams();
  const supportedLocale = locale as SupportedLocale;
  const queryClient = useQueryClient();
  const location = useLocation();
  const committedPath = useRouterState({ select: committedRoutePathname });
  const navigate = useNavigate();
  const { session } = Route.useRouteContext();
  const openSettings = useSettingsDialog((state) => state.openSettings);
  const title = useLibraryRouteTitle(committedPath);
  const canUpload = session.roles.includes("user") || session.roles.includes("admin");
  const { visibility, open: openSheet } = useUploaderKit();
  const uploadOpen = visibility === "open";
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
  };
  const scope = authScope(supportedLocale);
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
        brand={common("appName")}
        title={title}
        backNavigation={{
          ...createAppBackNavigation(
            "web",
            {
              webOrigin: env.VITE_WEB_ORIGIN,
              gatewayOrigin: env.VITE_GATEWAY_ORIGIN,
            },
            absoluteAppHref(
              "web",
              routeHref(urlRegistry.web.overview, { locale }),
              env.VITE_WEB_ORIGIN,
              env.VITE_GATEWAY_ORIGIN,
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
        navigationAction={
          canUpload && (
            <WebUploadAction
              label={actions("upload")}
              open={uploadOpen}
              onOpen={() => openSheet()}
            />
          )
        }
        navigation={<LibraryNavigation locale={locale} />}
        navigationFooter={<LibraryFooterNavigation />}
        account={{
          onNavigate: () => openSettings("profile"),
          identity: accountIdentity,
        }}
        signingOut={signingOut.isPending}
        onSignOut={signOut}
      >
        <Outlet />
      </ApplicationShell>
      <SettingsDialogHost locale={locale} session={session} />
      {canUpload && (uploaderActivated || visibility !== "closed") && (
        <Suspense fallback={null}>
          <LazyUploadSheet labels={uploadLabels} direction={locale === "ur-IN" ? "rtl" : "ltr"} />
        </Suspense>
      )}
    </>
  );
}
