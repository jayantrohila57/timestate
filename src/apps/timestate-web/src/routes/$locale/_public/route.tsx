import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { PublicFrame, PublicHomeFrame } from "@timestate/feature-shell-kit";

export const Route = createFileRoute("/$locale/_public")({
  component: PublicRoute,
});

function PublicRoute() {
  const common = useTranslations("Common");
  const shell = useTranslations("Shell");
  const web = useTranslations("Web");
  return (
    <PublicFrame
      brand={common("appName")}
      centerContent
      themeLabels={{
        toggleTheme: shell("toggleTheme"),
        lightTheme: shell("lightTheme"),
        darkTheme: shell("darkTheme"),
        systemTheme: shell("systemTheme"),
        themeError: shell("themeError"),
      }}
    >
      <PublicHomeFrame title={common("appName")} description={web("homeDescription")}>
        <Outlet />
      </PublicHomeFrame>
    </PublicFrame>
  );
}
