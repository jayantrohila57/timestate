import { createFileRoute, Outlet } from "@tanstack/react-router";
import { FilesIcon, LockKeyholeIcon, WalletCardsIcon } from "lucide-react";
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
      <PublicHomeFrame
        title={common("appName")}
        description={web("homeDescription")}
        footer={{
          notice: web("homeTermsNotice"),
          copyright: web("homeCopyright", { year: new Date().getFullYear() }),
          ...(typeof window !== "undefined" && window.location.protocol === "https:"
            ? { security: web("homeSecureConnection") }
            : {}),
        }}
        highlights={[
          {
            icon: WalletCardsIcon,
            title: web("homeFinancesTitle"),
            description: web("homeFinancesDescription"),
          },
          {
            icon: FilesIcon,
            title: web("homeEvidenceTitle"),
            description: web("homeEvidenceDescription"),
          },
          {
            icon: LockKeyholeIcon,
            title: web("homePrivacyTitle"),
            description: web("homePrivacyDescription"),
          },
        ]}
      >
        <Outlet />
      </PublicHomeFrame>
    </PublicFrame>
  );
}
