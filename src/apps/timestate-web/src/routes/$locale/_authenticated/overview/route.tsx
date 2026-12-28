import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { SectionFrame } from "@timestate/feature-shell-kit";

export const Route = createFileRoute("/$locale/_authenticated/overview")({
  component: SectionLayout,
});

function SectionLayout() {
  const t = useTranslations("Web.sections");
  return (
    <SectionFrame title={t("overviewTitle")} description={t("overviewDescription")}>
      <Outlet />
    </SectionFrame>
  );
}
