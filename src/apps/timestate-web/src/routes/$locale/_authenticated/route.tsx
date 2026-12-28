import type { SupportedLocale } from "@timestate/feature-intl";
import type { RouterContext } from "@/router-context";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Outlet,
  redirect,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useTranslations } from "use-intl";

import { ApplicationShell, navigateAcrossApps } from "@timestate/feature-shell-kit";
import { RegistryBreadcrumbs, UrlPresentationProvider } from "@timestate/feature-url-registry";
import { useAuthSignOut } from "@timestate/module-auth/client";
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
      <AuthenticatedShell />
    </UrlPresentationProvider>
  );
}

function AuthenticatedShell() {
  const common = useTranslations("Common");
  const labels = useTranslations("Shell");
  const nav = useTranslations("Web.nav");
  const { locale } = Route.useParams();
  const supportedLocale = locale as SupportedLocale;
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = Route.useRouteContext();
  const title = useLibraryRouteTitle(location.pathname);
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
    <ApplicationShell
      brand={common("appName")}
      brandDescription={labels("webBrandDescription")}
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
  );
}
