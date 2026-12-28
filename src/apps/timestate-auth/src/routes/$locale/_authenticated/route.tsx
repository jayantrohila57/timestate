import type { SupportedLocale } from "@timestate/feature-intl";
import type { RouterContext } from "@/router-context";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useTranslations } from "use-intl";

import {
  ApplicationShell,
  navigateAcrossApps,
  ShellNavDisclosure,
  ShellNavGroup,
  ShellNavIcon,
  useNavAccordion,
  useShellKit,
} from "@timestate/feature-shell-kit";
import {
  committedRoutePathname,
  LocalizedRouteIndicators,
  RegistryBreadcrumbs,
  UrlPresentationProvider,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import { useAuthSignOut } from "@timestate/module-auth/client";
import {
  absoluteAppHref,
  appBasepath,
  createAppBackNavigation,
} from "@timestate/packages-config/auth-redirect";
import {
  isRoutePath,
  routeHref,
  routeIdOf,
  urlNavigation,
  urlNavigationGroups,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

import { env } from "@/env";
import {
  authScope,
  authSessionQueryKey,
  authSessionQueryOptions,
  clearAuthCache,
} from "@/lib/auth-query";
import { authRouteIcons } from "@/lib/auth-section";

export const Route = createFileRoute("/$locale/_authenticated")({
  beforeLoad: async ({ context, params, location }) => {
    const { queryClient } = context as RouterContext;
    const locale = params.locale as SupportedLocale;
    const session = await queryClient.fetchQuery(authSessionQueryOptions(locale));
    if (!session)
      throw redirect({
        to: urlRegistry.auth.signIn.path,
        params: { locale },
        search: { returnTo: new URL(location.publicHref, env.VITE_AUTH_ORIGIN).href },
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
  const { locale } = Route.useParams();
  const supportedLocale = locale as SupportedLocale;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const committedPath = useRouterState({ select: committedRoutePathname });
  const { session } = Route.useRouteContext();
  const t = useTranslations();
  const accountPresentation = useRoutePresentation("auth.account", "breadcrumb");
  const title = t(accountPresentation.titleKey);
  const scope = authScope(supportedLocale);
  const sessionQuery = useQuery(authSessionQueryOptions(supportedLocale));
  const signingOut = useAuthSignOut(scope);
  const signOutIntent = useRef(false);
  useEffect(() => {
    if (sessionQuery.isSuccess && !sessionQuery.data && !signOutIntent.current) {
      void navigate({
        to: urlRegistry.auth.signIn.path,
        params: { locale },
        search: {},
      });
    }
  }, [sessionQuery.isSuccess, sessionQuery.data, navigate, locale]);
  async function signOut() {
    if (signOutIntent.current) return;
    signOutIntent.current = true;
    try {
      await signingOut.mutateAsync({ query: {}, params: {}, body: {} });
      await clearAuthCache(queryClient, scope);
      queryClient.setQueryData(authSessionQueryKey(supportedLocale), null);
      await navigate({ to: urlRegistry.auth.signIn.path, params: { locale }, search: {} });
    } catch (error) {
      signOutIntent.current = false;
      throw error;
    }
  }
  return (
    <ApplicationShell
      brand={common("appName")}
      title={title}
      backNavigation={{
        ...createAppBackNavigation(
          "auth",
          {
            authOrigin: env.VITE_AUTH_ORIGIN,
            webOrigin: env.VITE_WEB_ORIGIN,
            consoleOrigin: env.VITE_CONSOLE_ORIGIN,
            gatewayOrigin: env.VITE_GATEWAY_ORIGIN,
          },
          (() => {
            const accountHome = absoluteAppHref(
              "auth",
              routeHref(urlRegistry.auth.account, { locale }),
              env.VITE_AUTH_ORIGIN,
              env.VITE_GATEWAY_ORIGIN,
            );
            return new URL(accountHome).pathname === window.location.pathname
              ? absoluteAppHref(
                  "web",
                  routeHref(urlRegistry.web.overview, { locale }),
                  env.VITE_WEB_ORIGIN,
                  env.VITE_GATEWAY_ORIGIN,
                )
              : accountHome;
          })(),
        ),
        onLocalFallback: (href) => {
          const url = new URL(href);
          void navigate({ href: url.pathname + url.search + url.hash, replace: true });
        },
      }}
      breadcrumbs={
        <RegistryBreadcrumbs
          roles={session.roles}
          app="auth"
          home={{
            href: absoluteAppHref(
              "web",
              routeHref(urlRegistry.web.overview, { locale }),
              env.VITE_WEB_ORIGIN,
              env.VITE_GATEWAY_ORIGIN,
            ),
            label: labels("backToWorkspace"),
            onNavigate: navigateAcrossApps,
          }}
          basepath={appBasepath("auth", env.VITE_GATEWAY_ORIGIN)}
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
        account: t("Web.nav.account"),
        accountMenu: labels("accountMenu"),
        signOutError: labels("signOutError"),
        signOut: labels("signOut"),
        signingOut: labels("signingOut"),
        loadingNavigation: labels("loadingNavigation"),
      }}
      navigation={<AuthSidebarNavigation locale={locale} />}
      account={{
        href: absoluteAppHref(
          "auth",
          routeHref(urlRegistry.auth.account, { locale }),
          env.VITE_AUTH_ORIGIN,
          env.VITE_GATEWAY_ORIGIN,
        ),
        roleSummary: labels("roleSummary", { roles: session.roles.join(", ") }),
      }}
      signingOut={signingOut.isPending}
      onSignOut={signOut}
    >
      <Outlet />
    </ApplicationShell>
  );
}

function AuthSidebarNavigation({ locale }: { locale: string }) {
  const t = useTranslations(),
    { closeMobile } = useShellKit();
  const pathname = useRouterState({ select: committedRoutePathname });
  const groups = [
    {
      id: "personal",
      labelKey: urlNavigationGroups["auth.personal"].labelKey,
      icon: "user-circle" as const,
      items: urlNavigation.auth.personal,
    },
    ...urlNavigation.auth.sections.map((section) => ({
      id: section.parent.path,
      labelKey: section.parent.labelKey,
      icon: section.parent.icon,
      items: section.children,
    })),
  ];
  const active = groups.find((group) =>
    group.items.some((route) =>
      isRoutePath(
        pathname,
        routeHref(route, { locale }),
        route.path !== urlRegistry.auth.account.path,
      ),
    ),
  )?.id;
  const { preview, toggle } = useNavAccordion(active);
  const views = useRoutePresentationList(
    urlNavigation.auth.sidebar.map((route) => routeIdOf("auth", route)),
    "sidebar",
  );
  return (
    <ShellNavGroup label={t("Web.nav.account")}>
      {groups.map((group) => (
        <ShellNavDisclosure
          key={group.id}
          label={t(group.labelKey)}
          icon={authRouteIcons[group.icon]}
          open={active === group.id || preview === group.id}
          pinned={active === group.id}
          onToggle={() => toggle(group.id)}
        >
          {group.items.map((route) => {
            const view = views.find((item) => item.route.path === route.path);
            return (
              <Link
                key={route.path}
                to={route.path}
                title={t(view?.labelKey ?? route.labelKey)}
                params={{ locale }}
                activeOptions={{
                  exact: route.path === urlRegistry.auth.account.path,
                  includeSearch: false,
                }}
                activeProps={{ "aria-current": "page" }}
                onClick={closeMobile}
              >
                <ShellNavIcon icon={authRouteIcons[route.icon]} />
                <span className="shell-nav-label">{t(view?.labelKey ?? route.labelKey)}</span>
                {view && <LocalizedRouteIndicators presentation={view} />}
              </Link>
            );
          })}
        </ShellNavDisclosure>
      ))}
    </ShellNavGroup>
  );
}
