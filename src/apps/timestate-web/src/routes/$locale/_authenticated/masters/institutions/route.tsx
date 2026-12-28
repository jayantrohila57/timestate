import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { SectionFrame } from "@timestate/feature-shell-kit";
import { useRoutePresentation } from "@timestate/feature-url-registry";
import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/masters/institutions")({
  component: InstitutionsSection,
});

function InstitutionsSection() {
  const t = useTranslations();
  const view = useRoutePresentation("web.institutions", "breadcrumb");

  return (
    <SectionFrame
      title={t(view.titleKey)}
      description={t(view.descriptionKey ?? urlRegistry.web.institutions.descriptionKey)}
    >
      <Outlet />
    </SectionFrame>
  );
}
