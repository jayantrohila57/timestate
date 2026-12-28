import type { SupportedLocale } from "@timestate/feature-intl";
import type { QueryScope } from "@timestate/feature-query-kit";
import type { UploadSheetLabels } from "@timestate/module-upload/sheet";
import type { RouterContext } from "@/router-context";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Outlet,
  redirect,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { lazy, useEffect, useRef } from "react";
import { useTranslations } from "use-intl";

import { defaultDisplayPreferences } from "@timestate/feature-intl";
import { createSheetManager } from "@timestate/feature-sheet-manager";
import { ApplicationShell, navigateAcrossApps, useShellKit } from "@timestate/feature-shell-kit";
import { RegistryBreadcrumbs, UrlPresentationProvider } from "@timestate/feature-url-registry";
import { useAuthSignOut } from "@timestate/module-auth/client";
import { UploadSidebarAction } from "@timestate/module-upload/trigger";
import {
  absoluteAppHref,
  buildAuthUrl,
  createAppBackNavigation,
} from "@timestate/packages-config/auth-redirect";
import { routeHref, urlRegistry } from "@timestate/packages-config/url-registry";

import { env } from "@/env";
import { authAccountHref, libraryAuthHref } from "@/lib/auth-navigation";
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

const sheets = createSheetManager<{ upload: Record<string, never> }>();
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
        href: libraryAuthHref(locale, "sign-in", new URL(location.href, env.VITE_WEB_ORIGIN).href),
        reloadDocument: true,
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
      <sheets.Provider key={actorKey}>
        <AuthenticatedShell />
      </sheets.Provider>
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
  const navigate = useNavigate();
  const { session } = Route.useRouteContext();
  const title = useLibraryRouteTitle(location.pathname);
  const canUpload = session.roles.includes("user") || session.roles.includes("admin");
  const openSheet = sheets.useManager((state) => state.open);
  const uploadOpen = sheets.useManager((state) => state.active?.id === "upload");
  const legacyOpen = new URLSearchParams(location.searchStr).get("upload") === "1";
  const consumedLegacy = useRef<string | null>(null);
  useEffect(() => {
    if (!legacyOpen || consumedLegacy.current === location.href) return;
    consumedLegacy.current = location.href;
    if (canUpload) openSheet("upload", {});
    const next = new URL(location.href, env.VITE_WEB_ORIGIN);
    next.searchParams.delete("upload");
    void navigate({ href: `${next.pathname}${next.search}${next.hash}`, replace: true });
  }, [legacyOpen, location.href, canUpload, openSheet, navigate]);
  const uploadScope: QueryScope = {
    actorId: session.id,
    preferences: defaultDisplayPreferences(supportedLocale),
    config: { apiOrigin: env.VITE_API_ORIGIN },
  };
  const uploadLabels: UploadSheetLabels = {
    title: sheetCopy("title"),
    description: sheetCopy("description"),
    close: sheetCopy("close"),
  };
  const scope = authScope(supportedLocale);
  const sessionQuery = useQuery(authSessionQueryOptions(supportedLocale));
  const signingOut = useAuthSignOut(scope);
  const signOutIntent = useRef(false);
  useEffect(() => {
    if (sessionQuery.isSuccess && !sessionQuery.data && !signOutIntent.current) {
      window.location.assign(
        libraryAuthHref(locale, "sign-in", new URL(location.href, env.VITE_WEB_ORIGIN).href),
      );
    }
  }, [sessionQuery.isSuccess, sessionQuery.data, location.href, locale]);
  async function signOut() {
    if (signOutIntent.current) return;
    signOutIntent.current = true;
    try {
      await signingOut.mutateAsync({ query: {}, params: {}, body: {} });
      await clearAuthCache(queryClient, scope);
      queryClient.setQueryData(authSessionQueryKey(supportedLocale), null);
      navigateAcrossApps(
        buildAuthUrl(env.VITE_AUTH_ORIGIN, locale, "sign-in", undefined, env.VITE_GATEWAY_ORIGIN),
      );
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
              authOrigin: env.VITE_AUTH_ORIGIN,
              webOrigin: env.VITE_WEB_ORIGIN,
              consoleOrigin: env.VITE_CONSOLE_ORIGIN,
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
            pathname={location.pathname}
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
              onOpen={() => openSheet("upload", {})}
            />
          )
        }
        navigation={<LibraryNavigation locale={locale} />}
        navigationFooter={<LibraryFooterNavigation locale={locale} />}
        account={{
          href: authAccountHref(locale),
          documentNavigation: true,
          roleSummary: labels("roleSummary", { roles: session.roles.join(", ") }),
        }}
        signingOut={signingOut.isPending}
        onSignOut={signOut}
      >
        <Outlet />
      </ApplicationShell>
      {canUpload && (
        <sheets.Host
          loadingTitle={uploadLabels.title}
          loadingDescription={uploadLabels.description}
          closeLabel={uploadLabels.close}
          direction={locale === "ur-IN" ? "rtl" : "ltr"}
          popupClassName="max-w-lg"
          render={(_entry, controls) => (
            <LazyUploadSheet scope={uploadScope} labels={uploadLabels} {...controls} />
          )}
        />
      )}
    </>
  );
}
