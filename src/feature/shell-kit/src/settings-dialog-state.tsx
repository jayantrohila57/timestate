import type { LegalSupportDestination } from "@timestate/packages-config/url-registry";
import type { ReactNode } from "react";
import type { StoreApi } from "zustand";

import { createContext, useContext, useState } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import {
  defaultLegalSupportDestination,
  settingsDialogGroups,
  settingsDialogItems,
} from "@timestate/packages-config/url-registry";

type GroupDescriptor = (typeof settingsDialogGroups)[number];
export type SettingsLeafPath = GroupDescriptor["children"][number]["id"];
export type SettingsFamilyPath =
  | GroupDescriptor["id"]
  | "overview"
  | "appearance"
  | "language"
  | "region"
  | "currency"
  | "dateTime"
  | "numbers"
  | "theme"
  | "density"
  | "sidebar"
  | "zoom"
  | "storageUsage";
export type SettingsDestination = SettingsLeafPath | SettingsFamilyPath;
function resolveSettingsLeaf(path: SettingsDestination): SettingsLeafPath {
  if (path === "overview" || path === "account") return settingsDialogItems.profile.id;
  if (path === "storageUsage") return settingsDialogItems.storage.id;
  if (["appearance", "theme", "density", "sidebar", "zoom"].includes(path))
    return settingsDialogItems.preferences.id;
  if (path === "language" || path === "region") return settingsDialogItems.languageRegion.id;
  if (path === "currency" || path === "dateTime" || path === "numbers")
    return settingsDialogItems.currencyFormats.id;
  return (
    settingsDialogGroups.find((group) => group.id === path)?.children[0].id ??
    (path as SettingsLeafPath)
  );
}
export type SettingsDialogState = {
  readonly dialog: "settings" | "help" | null;
  readonly selected: SettingsLeafPath;
  readonly helpSelected: LegalSupportDestination;
  readonly activityId: string | undefined;
  openSettings: (destination?: SettingsDestination) => void;
  closeSettings: () => void;
  openHelp: (destination?: LegalSupportDestination) => void;
  selectHelp: (destination: LegalSupportDestination) => void;
  closeHelp: () => void;
  selectSettings: (destination: SettingsDestination) => void;
  selectActivity: (id: string) => void;
  clearActivity: () => void;
};
export function createSettingsDialogStore(): StoreApi<SettingsDialogState> {
  return createStore<SettingsDialogState>()((set) => ({
    dialog: null,
    selected: settingsDialogItems.profile.id,
    helpSelected: defaultLegalSupportDestination,
    activityId: undefined,
    openSettings: (destination) =>
      set((state) => ({
        dialog: "settings",
        selected: destination ? resolveSettingsLeaf(destination) : state.selected,
        activityId: destination ? undefined : state.activityId,
      })),
    closeSettings: () =>
      set((state) => ({ dialog: state.dialog === "settings" ? null : state.dialog })),
    openHelp: (destination) =>
      set((state) => ({ dialog: "help", helpSelected: destination ?? state.helpSelected })),
    selectHelp: (destination) => set({ helpSelected: destination }),
    closeHelp: () => set((state) => ({ dialog: state.dialog === "help" ? null : state.dialog })),
    selectSettings: (destination) =>
      set({ selected: resolveSettingsLeaf(destination), activityId: undefined }),
    selectActivity: (id) => {
      if (id.trim()) set({ selected: settingsDialogItems.accountActivity.id, activityId: id });
    },
    clearActivity: () => set({ activityId: undefined }),
  }));
}
const SettingsDialogContext = createContext<StoreApi<SettingsDialogState> | null>(null);
/** Scoped to the mounted authenticated shell; unmounting or changing actor resets it. */
export function SettingsDialogProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createSettingsDialogStore);
  return <SettingsDialogContext.Provider value={store}>{children}</SettingsDialogContext.Provider>;
}
export function useSettingsDialog<T>(selector: (state: SettingsDialogState) => T): T {
  const store = useContext(SettingsDialogContext);
  if (!store) throw new Error("Settings dialog requires an authenticated SettingsDialogProvider");
  return useStore(store, selector);
}
