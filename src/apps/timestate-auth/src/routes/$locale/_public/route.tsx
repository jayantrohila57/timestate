import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { PublicFrame } from "@timestate/feature-shell-kit";
import { matchUrlRoute } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_public")({
  component: PublicRoute,
});

function PublicRoute() {
  const common = useTranslations("Common");
  const shell = useTranslations("Shell");
  const route = matchUrlRoute("auth", useLocation().pathname);
  return (
    <PublicFrame
      brand={common("appName")}
      centerContent={route?.id === "auth.signIn" || route?.id === "auth.signUp"}
      themeLabels={{
        toggleTheme: shell("toggleTheme"),
        lightTheme: shell("lightTheme"),
        darkTheme: shell("darkTheme"),
        systemTheme: shell("systemTheme"),
        themeError: shell("themeError"),
      }}
    >
      <Outlet />
    </PublicFrame>
  );
}
