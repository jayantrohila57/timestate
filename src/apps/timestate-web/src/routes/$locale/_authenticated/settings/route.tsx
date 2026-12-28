import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { SectionFrame } from "@timestate/feature-shell-kit";

export const Route = createFileRoute("/$locale/_authenticated/settings")({
  component: SectionLayout,
});

function SectionLayout() {
  const t = useTranslations("Web.sections");
  return (
    <SectionFrame title={t("appSettingsTitle")} description={t("appSettingsDescription")}>
      <Outlet />
    </SectionFrame>
  );
}
