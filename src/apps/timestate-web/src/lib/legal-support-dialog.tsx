import type { LegalSupportDestination } from "@timestate/packages-config/url-registry";
import type { ReactNode } from "react";
import type { StoreApi } from "zustand";

import { createContext, useContext, useState } from "react";
import { useTranslations } from "use-intl";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import {
  ShellPageEmptyState,
  WorkspaceDialog,
  WorkspaceDialogNavGroup,
  WorkspaceDialogNavItem,
  WorkspaceDialogPage,
} from "@timestate/feature-shell-kit";
import {
  defaultLegalSupportDestination,
  helpSupportDialog,
  legalSupportGroups,
} from "@timestate/packages-config/url-registry";

import { accountRouteIcons } from "@/lib/account-section";
import { PrivacyNotice } from "@/lib/privacy-notice";

type LegalSupportState = {
  open: boolean;
  selected: LegalSupportDestination;
  openLegal: (destination?: LegalSupportDestination) => void;
  closeLegal: () => void;
  select: (destination: LegalSupportDestination) => void;
};
const PublicLegalContext = createContext<StoreApi<LegalSupportState> | null>(null);
/** Public layout only provides legal-dialog state; account settings remain authenticated. */
export function PublicLegalSupportProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() =>
    createStore<LegalSupportState>()((set) => ({
      open: false,
      selected: defaultLegalSupportDestination,
      openLegal: (destination) =>
        set((state) => ({ open: true, selected: destination ?? state.selected })),
      closeLegal: () => set({ open: false }),
      select: (selected) => set({ selected }),
    })),
  );
  return <PublicLegalContext.Provider value={store}>{children}</PublicLegalContext.Provider>;
}
export function usePublicLegalSupport<T>(selector: (state: LegalSupportState) => T): T {
  const store = useContext(PublicLegalContext);
  if (!store) throw new Error("Public legal support requires its public layout provider");
  return useStore(store, selector);
}

export function LegalSupportDialog({
  open,
  onOpenChange,
  selected,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selected: LegalSupportDestination;
  onSelect: (destination: LegalSupportDestination) => void;
}) {
  const t = useTranslations();
  const item = legalSupportGroups
    .flatMap((group) => [...group.children])
    .find((child) => child.id === selected);
  if (!item) return null;
  return (
    <WorkspaceDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t(helpSupportDialog.titleKey)}
      description={t(helpSupportDialog.descriptionKey)}
      closeLabel={t(helpSupportDialog.closeLabelKey)}
      navigation={legalSupportGroups.map((group) => (
        <WorkspaceDialogNavGroup key={group.id} label={t(group.labelKey)}>
          {group.children.map((child) => (
            <WorkspaceDialogNavItem
              key={child.id}
              label={t(child.labelKey)}
              icon={accountRouteIcons[child.icon]}
              active={selected === child.id}
              onSelect={() => onSelect(child.id)}
            />
          ))}
        </WorkspaceDialogNavGroup>
      ))}
    >
      <WorkspaceDialogPage
        key={item.id}
        title={t(item.labelKey)}
        description={t(item.descriptionKey)}
        icon={accountRouteIcons[item.icon]}
      >
        {selected === "privacy" ? (
          <PrivacyNotice />
        ) : (
          <ShellPageEmptyState
            title={t("AuthSections.comingSoon")}
            description={t("AuthSections.comingSoonDescription")}
          />
        )}
      </WorkspaceDialogPage>
    </WorkspaceDialog>
  );
}
