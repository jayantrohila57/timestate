import { useLocation } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { ShellPageEmptyState } from "@timestate/feature-shell-kit";
import { matchUrlRoute } from "@timestate/packages-config/url-registry";

export function WebEmptyState() {
  const t = useTranslations();
  const pathname = useLocation().pathname;
  const match = matchUrlRoute("web", pathname);
  const label = t(match?.route.labelKey ?? "Common.appName");

  return (
    <ShellPageEmptyState
      title={t("Web.emptyPage.title")}
      description={t("Web.emptyPage.description", { page: label })}
    />
  );
}
