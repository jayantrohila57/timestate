import { createFileRoute } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { ShellPageEmptyState } from "@timestate/feature-shell-kit";

export const Route = createFileRoute(
  "/$locale/_authenticated/legal-privacy/help-support/support-tickets/",
)({ component: Page });
function Page() {
  const t = useTranslations("AuthSections");
  return (
    <ShellPageEmptyState
      title={t("deferredTitle")}
      description={`${t("supportTicketsDescription")} ${t("deferredDescription")}`}
    />
  );
}
