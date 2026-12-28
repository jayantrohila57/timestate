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
import { useEffect, useRef } from "react";
import { useTranslations } from "use-intl";

import { ApplicationShell, navigateAcrossApps } from "@timestate/feature-shell-kit";
import {
  committedRoutePathname,
  RegistryBreadcrumbs,
  UrlPresentationProvider,
} from "@timestate/feature-url-registry";
import { useAccountMenuIdentity, useAuthSignOut } from "@timestate/module-auth/client";
import {
  absoluteAppHref,
  appBasepath,
  createAppBackNavigation,
} from "@timestate/packages-config/auth-redirect";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { env } from "@/env";
import {
  authScope,
  authSessionQueryKey,
  authSessionQueryOptions,
  clearAuthCache,
} from "@/lib/auth-query";
import {
  consoleAccountUrl,
  consoleLoginUrl,
  consoleSignedOutUrl,
} from "@/lib/console-auth-redirect";
import { ConsoleNavigation, useConsoleRouteTitle } from "@/lib/console-navigation";
import { RoutePending } from "@/lib/route-states";
import { sessionHasAdminRole } from "@/lib/session-roles";

export const Route = createFileRoute("/_admin")({
  beforeLoad: async ({ context, location }) => {
    const { queryClient } = context as RouterContext;
    const session = await queryClient.fetchQuery({
      ...authSessionQueryOptions(),
      staleTime: 0,
    });
    if (session === null) {
      throw redirect({ href: consoleLoginUrl(location.href), reloadDocument: true, replace: true });
    }
    if (!sessionHasAdminRole(session.roles))
      throw redirect({ to: urlRegistry.console.forbidden.path });
    return { session };
  },
  component: AdminLayout,
});

function AdminLayout() {
  const { session } = Route.useRouteContext();
  const actorKey = `${session.id}:${[...session.roles].sort().join(",")}`;
  return (
    <UrlPresentationProvider actorKey={actorKey}>
      <AdminShell />
    </UrlPresentationProvider>
  );
}

function AdminShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const committedPath = useRouterState({ select: committedRoutePathname });
  const queryClient = useQueryClient();
  const t = useTranslations("Console");
  const nav = useTranslations("Web.nav");
  const shell = useTranslations("Shell");
  const title = useConsoleRouteTitle(committedPath);
  const sessionQuery = useQuery({
    ...authSessionQueryOptions(),
    refetchOnWindowFocus: "always",
    refetchInterval: 30_000,
  });
  const scope = authScope();
  const signOutMutation = useAuthSignOut(scope);
  const session = sessionQuery.isSuccess ? sessionQuery.data : null;
  const accountIdentity = useAccountMenuIdentity(
    authScope(session?.id ?? null),
    Boolean(session && sessionHasAdminRole(session.roles)),
  );

  const redirectTarget = useRef<
    typeof urlRegistry.console.signIn.path | typeof urlRegistry.console.forbidden.path | null
  >(null);
  useEffect(() => {
    if (!sessionQuery.isSuccess || signOutMutation.isPending) return;
    let target:
      | typeof urlRegistry.console.signIn.path
      | typeof urlRegistry.console.forbidden.path
      | null = null;
    if (!session) target = urlRegistry.console.signIn.path;
    else if (!sessionHasAdminRole(session.roles)) target = urlRegistry.console.forbidden.path;
    if (target === null) {
      redirectTarget.current = null;
      return;
    }
    // A router transition itself can notify the mounted layout again. Redirect only once.
    if (redirectTarget.current === target) return;
    redirectTarget.current = target;
    if (target === urlRegistry.console.signIn.path) {
      window.location.replace(consoleLoginUrl(location.href));
    } else {
      void navigate({ to: target, replace: true });
    }
  }, [navigate, session, sessionQuery.isSuccess, location.href, signOutMutation.isPending]);

  async function signOut() {
    redirectTarget.current = urlRegistry.console.signIn.path;
    try {
      await signOutMutation.mutateAsync({ query: {}, params: {}, body: {} });
      await clearAuthCache(queryClient, scope);
      queryClient.setQueryData(authSessionQueryKey, null);
      navigateAcrossApps(consoleSignedOutUrl(), true);
    } catch (error) {
      redirectTarget.current = null;
      throw error;
    }
  }

  if (sessionQuery.isError && !session) throw sessionQuery.error;
  if (!(session && sessionHasAdminRole(session.roles))) {
    return <RoutePending />;
  }
  return (
    <ApplicationShell
      brand={t("brand")}
      title={title}
      backNavigation={{
        ...createAppBackNavigation(
          "console",
          {
            authOrigin: env.VITE_AUTH_ORIGIN,
            webOrigin: env.VITE_WEB_ORIGIN,
            consoleOrigin: env.VITE_CONSOLE_ORIGIN,
            gatewayOrigin: env.VITE_GATEWAY_ORIGIN,
          },
          absoluteAppHref(
            "console",
            urlRegistry.console.dashboard.path,
            env.VITE_CONSOLE_ORIGIN,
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
          app="console"
          basepath={appBasepath("console", env.VITE_GATEWAY_ORIGIN)}
          pathname={committedPath}
          fallbackLabel={title}
          onNavigate={(href) => void navigate({ href })}
        />
      }
      navigation={<ConsoleNavigation />}
      account={{
        href: consoleAccountUrl(),
        documentNavigation: true,
        identity: accountIdentity,
      }}
      labels={{
        navigation: shell("navigation"),
        toggleNavigation: shell("toggleNavigation"),
        collapseNavigation: shell("collapseNavigation"),
        expandNavigation: shell("expandNavigation"),
        goBack: shell("goBack"),
        goForward: shell("goForward"),
        toggleTheme: shell("toggleTheme"),
        lightTheme: shell("lightTheme"),
        darkTheme: shell("darkTheme"),
        systemTheme: shell("systemTheme"),
        actions: shell("headerActions"),
        themeError: shell("themeError"),
        account: nav("account"),
        accountMenu: shell("accountMenu"),
        signOutError: shell("signOutError"),
        signOut: shell("signOut"),
        signingOut: shell("signingOut"),
        loadingNavigation: shell("loadingNavigation"),
      }}
      signingOut={signOutMutation.isPending}
      onSignOut={signOut}
    >
      <Outlet />
    </ApplicationShell>
  );
}
