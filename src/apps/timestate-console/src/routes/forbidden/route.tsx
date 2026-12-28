import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { PublicFrame } from "@timestate/feature-shell-kit";
import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/forbidden")({ component: PublicLayout });

function PublicLayout() {
  const t = useTranslations("Console");
  return (
    <PublicFrame
      brand={<Link to={urlRegistry.console.dashboard.path}>{t("brand")}</Link>}
      subtitle={t("operatorTools")}
    >
      <Outlet />
    </PublicFrame>
  );
}
