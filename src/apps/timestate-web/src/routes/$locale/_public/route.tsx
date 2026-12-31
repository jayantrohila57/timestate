import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { FilesIcon, LockKeyholeIcon, WalletCardsIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { PublicFrame, PublicHomeFrame } from "@timestate/feature-shell-kit";
import { helpSupportDialog, urlRegistry } from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";

import {
  LegalSupportDialog,
  PublicLegalSupportProvider,
  usePublicLegalSupport,
} from "@/lib/legal-support-dialog";

export const Route = createFileRoute("/$locale/_public")({
  component: PublicRoute,
});

function PublicRoute() {
  return (
    <PublicLegalSupportProvider>
      <PublicLayout />
    </PublicLegalSupportProvider>
  );
}

function PublicLayout() {
  const { locale } = Route.useParams();
  const common = useTranslations("Common");
  const shell = useTranslations("Shell");
  const web = useTranslations("Web");
  const t = useTranslations();
  const open = usePublicLegalSupport((state) => state.open);
  const selected = usePublicLegalSupport((state) => state.selected);
  const openLegal = usePublicLegalSupport((state) => state.openLegal);
  const closeLegal = usePublicLegalSupport((state) => state.closeLegal);
  const select = usePublicLegalSupport((state) => state.select);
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
          actions: (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={urlRegistry.web.privacy.path}
                params={{ locale }}
                className="text-xs underline"
              >
                {t(urlRegistry.web.privacy.labelKey)}
              </Link>
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 text-xs"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => openLegal()}
              >
                {t(helpSupportDialog.labelKey)}
              </Button>
            </div>
          ),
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
        <p className="text-xs text-muted-foreground">
          Private alpha · Fictional test documents only.
        </p>
        <Outlet />
      </PublicHomeFrame>
      <LegalSupportDialog
        open={open}
        selected={selected}
        onSelect={select}
        onOpenChange={(next) => (next ? openLegal() : closeLegal())}
      />
    </PublicFrame>
  );
}
