import type { SessionUser } from "@timestate/module-auth/client";

import { useEffect } from "react";
import { useTranslations } from "use-intl";

import {
  useSettingsDialog,
  WorkspaceDialog,
  WorkspaceDialogNavGroup,
  WorkspaceDialogNavItem,
  WorkspaceDialogPage,
} from "@timestate/feature-shell-kit";
import { settingsDialogGroups, settingsDialogItems } from "@timestate/packages-config/url-registry";

import { AccountDialogContent, accountLinkReturnKey } from "@/lib/account-content";
import { accountRouteIcons } from "@/lib/account-section";
import { LegalSupportDialog } from "@/lib/legal-support-dialog";
import { SettingsContent } from "@/lib/settings-content";

export function SettingsDialogHost({ locale, session }: { locale: string; session: SessionUser }) {
  const t = useTranslations();
  const dialog = useSettingsDialog((state) => state.dialog),
    closeHelp = useSettingsDialog((state) => state.closeHelp),
    helpSelected = useSettingsDialog((state) => state.helpSelected),
    selectHelp = useSettingsDialog((state) => state.selectHelp),
    selected = useSettingsDialog((state) => state.selected),
    select = useSettingsDialog((state) => state.selectSettings),
    openSettings = useSettingsDialog((state) => state.openSettings),
    closeSettings = useSettingsDialog((state) => state.closeSettings),
    activityId = useSettingsDialog((state) => state.activityId),
    selectActivity = useSettingsDialog((state) => state.selectActivity),
    clearActivity = useSettingsDialog((state) => state.clearActivity);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(accountLinkReturnKey);
      if (!raw) return;
      sessionStorage.removeItem(accountLinkReturnKey);
      const stored: { actor?: string; expires?: number } = JSON.parse(raw);
      if (
        stored.actor === session.id &&
        typeof stored.expires === "number" &&
        stored.expires > Date.now()
      )
        openSettings("connectedAccounts");
    } catch {
      /* No storage access, no special return navigation. */
    }
  }, [openSettings, session.id]);
  if (dialog === "help")
    return (
      <LegalSupportDialog
        open
        selected={helpSelected}
        onSelect={selectHelp}
        onOpenChange={(next) => {
          if (!next) closeHelp();
        }}
      />
    );
  const group = settingsDialogGroups.find((item) =>
    item.children.some((child) => child.id === selected),
  );
  const child = group?.children.find((route) => route.id === selected);
  if (!(group && child)) return null;
  return (
    <WorkspaceDialog
      open={dialog === "settings"}
      onOpenChange={(next) => (next ? openSettings() : closeSettings())}
      width="wide"
      title={t(settingsDialogItems.settings.titleKey)}
      description={t(settingsDialogItems.settings.descriptionKey)}
      closeLabel={t("Web.actions.closeSettings")}
      navigation={settingsDialogGroups.map((group) => (
        <WorkspaceDialogNavGroup key={group.labelKey} label={t(group.labelKey)}>
          {group.children.map((leaf) => (
            <WorkspaceDialogNavItem
              key={leaf.id}
              icon={
                accountRouteIcons[leaf.icon as keyof typeof accountRouteIcons] ??
                accountRouteIcons.settings
              }
              label={t(leaf.labelKey)}
              active={selected === leaf.id}
              onSelect={() => select(leaf.id)}
            />
          ))}
        </WorkspaceDialogNavGroup>
      ))}
    >
      <div key={child.id} data-settings-card={child.id} className="min-w-0 w-full">
        <WorkspaceDialogPage
          title={t(child.titleKey)}
          description={t(child.descriptionKey)}
          icon={accountRouteIcons[child.icon as keyof typeof accountRouteIcons]}
        >
          {(group.id === "preferences" && child.id !== settingsDialogItems.notifications.id) ||
          group.id === "aiUsage" ? (
            <SettingsContent page={child.id} locale={locale} session={session} />
          ) : (
            <AccountDialogContent
              page={child.id}
              locale={locale}
              session={session}
              activityId={activityId}
              onActivity={selectActivity}
              onActivityBack={clearActivity}
            />
          )}
        </WorkspaceDialogPage>
      </div>
    </WorkspaceDialog>
  );
}
