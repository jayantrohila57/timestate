import { createFileRoute } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { urlRegistry } from "@timestate/packages-config/url-registry";

import { PrivacyNotice } from "@/lib/privacy-notice";

export const Route = createFileRoute("/$locale/_public/privacy")({
  component: PrivacyPage,
});

function PrivacyPage() {
  const t = useTranslations();
  return (
    <div className="grid w-full min-w-0 gap-3">
      <h1 className="text-lg font-semibold">{t(urlRegistry.web.privacy.titleKey)}</h1>
      <PrivacyNotice />
    </div>
  );
}
