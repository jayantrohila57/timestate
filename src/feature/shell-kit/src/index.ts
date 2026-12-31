"use client";

export type {
  UiAction,
  UiActionContext,
  UiCommandPaletteLabels,
} from "@timestate/feature-action-kit";

export {
  UiActionProvider,
  UiCommandPalette,
  useRegisterUiAction,
  useUiActionBinding,
  useUiActionBindings,
  useUiActionRegistry,
} from "@timestate/feature-action-kit";

export {
  ApplicationShell,
  type ApplicationShellProps,
  RoutePlaceholder,
} from "./application-shell.js";
export { navigateAcrossApps, useDocumentNavigationPending } from "./document-navigation.js";
export { useNavAccordion } from "./nav-accordion.js";
export {
  PublicFrame,
  PublicHomeActions,
  PublicHomeFrame,
  SectionFrame,
  ShellExpandableNavGroup,
  ShellNavDisclosure,
  ShellNavGroup,
  ShellNavIcon,
  ShellNavLink,
} from "./presentation.js";
export {
  classifyRouteError,
  type RouteStateKind,
  type RouteStateMessages,
  RouteStateView,
  type RouteStateViewProps,
  ShellPageEmptyState,
} from "./route-state.js";
export { navigateBackSafely, type ShellBackNavigation } from "./safe-back.js";
export { type SectionTab, SectionTabs, type SectionTabsProps } from "./section-tabs.js";
export {
  createSettingsDialogStore,
  type SettingsDestination,
  SettingsDialogProvider,
  type SettingsDialogState,
  type SettingsFamilyPath,
  type SettingsLeafPath,
  useSettingsDialog,
} from "./settings-dialog-state.js";
export {
  ShellHeader,
  type ShellHeaderProps,
  ShellInset,
  ShellKit,
  ShellProvider,
  type ShellProviderProps,
  ShellSecondaryHeader,
  ShellSection,
  type ShellSectionProps,
  ShellSectionState,
  ShellSidebar,
  type ShellSidebarProps,
  type ShellState,
  type ShellStateProps,
  ShellTrigger,
  useShellKit,
} from "./shell-kit.js";
export {
  getListScrollEdges,
  ShellList,
  ShellListContent,
  ShellListFooter,
  ShellListRoot,
  ShellListToolbar,
} from "./shell-list.js";
export { initializeShellTheme, useShellTheme } from "./theme.js";
export { shellViewTransitionOptions } from "./view-transition.js";
export {
  WorkspaceDialog,
  WorkspaceDialogNavGroup,
  WorkspaceDialogNavItem,
  WorkspaceDialogPage,
} from "./workspace-dialog.js";
