import type { ReactNode } from "react";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  Clock3Icon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from "lucide-react";
import { useSyncExternalStore } from "react";

import {
  type AccountIdentity,
  ActionKit,
  type UiAction,
  useUiActionBindings,
} from "@timestate/feature-action-kit";
import { Button } from "@timestate/packages-ui/components/button";
import { Group, GroupSeparator } from "@timestate/packages-ui/components/group";
import { Separator } from "@timestate/packages-ui/components/separator";
import { Spinner } from "@timestate/packages-ui/components/spinner";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@timestate/packages-ui/components/tooltip";

import { navigateAcrossApps, useDocumentNavigationPending } from "./document-navigation.js";
import {
  canNavigateForward,
  navigateBackSafely,
  navigateForwardSafely,
  type ShellBackNavigation,
  subscribeNavigation,
} from "./safe-back.js";
import { ShellKit, useShellKit } from "./shell-kit.js";
import { useShellTheme } from "./theme.js";

const defaultLabels = {
  navigation: "Main navigation",
  toggleNavigation: "Toggle sidebar",
  collapseNavigation: "Collapse sidebar",
  expandNavigation: "Expand sidebar",
  goBack: "Go back",
  goForward: "Go forward",
  toggleTheme: "Toggle color theme",
  lightTheme: "Light",
  darkTheme: "Dark",
  systemTheme: "System",
  themeError: "Could not change theme. Try again.",
  actions: "Header actions",
  account: "Account",
  accountMenu: "Account menu",
  signOutError: "Could not sign out. Try again.",
  signOut: "Sign out",
  signingOut: "Signing out…",
  loadingNavigation: "Loading…",
};
export type ApplicationShellProps = {
  brand: string;
  brandVersion?: string;
  title: string;
  breadcrumbs?: ReactNode;
  navigation: ReactNode;
  navigationAction?: ReactNode;
  headerActions?: ReactNode;
  backNavigation: ShellBackNavigation;
  navigationFooter?: ReactNode;
  account?: {
    href?: string;
    identity?: AccountIdentity | undefined;
    documentNavigation?: boolean;
    onNavigate?: (href: string) => void;
  };
  signOutConfirmation?: {
    title: string;
    description: string;
    cancelLabel: string;
    confirmLabel: string;
  };
  signingOut: boolean;
  onSignOut: () => void | Promise<void>;
  children: ReactNode;
  labels?: typeof defaultLabels;
  direction?: "ltr" | "rtl";
  /** Optional controlled desktop sidebar state; compact/mobile sheet state stays local. */
  sidebarOpen?: boolean;
  onSidebarOpenChange?: (open: boolean) => void;
};

function SidebarBrand({ brand, version }: { brand: string; version?: string }) {
  return (
    <div className="app-shell-brand">
      <span
        aria-hidden="true"
        className="grid size-6 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"
        data-slot="shell-brand-logo"
      >
        <Clock3Icon className="size-3.5" aria-hidden />
      </span>
      <div className="app-shell-brand-copy">
        <span className="app-shell-brand-title">{brand}</span>
        <span className="app-shell-brand-stage" title={version ? `Beta · v${version}` : "Beta"}>
          Beta{version ? ` · v${version}` : ""}
        </span>
      </div>
    </div>
  );
}

function SidebarCollapse({
  collapseLabel,
  expandLabel,
  direction,
}: {
  collapseLabel: string;
  expandLabel: string;
  direction: "ltr" | "rtl";
}) {
  const { compact, open, mobileOpen, sidebarId, setOpen } = useShellKit();
  const expanded = compact ? mobileOpen : open;
  const Icon = expanded ? PanelLeftCloseIcon : PanelLeftOpenIcon;
  const label = expanded ? collapseLabel : expandLabel;
  const { setMobileOpen } = useShellKit();
  const invoke = useUiActionBindings([
    {
      id: "ui.sidebar.toggle",
      label,
      scope: "global",
      exposure: "searchable",
      run: () => (compact ? setMobileOpen(!mobileOpen) : setOpen(!open)),
    },
  ]);
  return (
    <div
      className="flex h-7 items-center justify-end px-1"
      data-slot="shell-sidebar-collapse-footer"
    >
      <Tooltip disableHoverablePopup>
        <TooltipTrigger
          delay={200}
          closeOnClick
          render={
            <Button
              variant="ghost"
              size="icon-xs"
              className="app-shell-collapse-toggle"
              type="button"
              aria-label={label}
              aria-expanded={expanded}
              aria-controls={sidebarId}
              data-slot="shell-brand-toggle"
              onClick={() => {
                void invoke("ui.sidebar.toggle").catch(() => undefined);
              }}
            />
          }
        >
          <Icon aria-hidden className="size-4 rtl:rotate-180" />
        </TooltipTrigger>
        <TooltipPopup side={direction === "rtl" ? "left" : "right"}>{label}</TooltipPopup>
      </Tooltip>
    </div>
  );
}

export function ApplicationShell({
  brand,
  brandVersion,
  title,
  breadcrumbs,
  navigation,
  navigationAction,
  headerActions,
  backNavigation,
  navigationFooter,
  account,
  signingOut,
  signOutConfirmation,
  onSignOut,
  children,
  labels = defaultLabels,
  direction = "ltr",
  sidebarOpen,
  onSidebarOpenChange,
}: ApplicationShellProps) {
  const { theme, setTheme } = useShellTheme();
  const navigating = useDocumentNavigationPending();
  const forwardAvailable = useSyncExternalStore(
    subscribeNavigation,
    () => canNavigateForward(backNavigation),
    () => false,
  );

  const shellActions: UiAction[] = [
    {
      id: "ui.navigation.back",
      label: labels.goBack,
      icon: <ArrowLeftIcon className="size-4" />,
      scope: "global",
      exposure: "searchable",
      run: () => navigateBackSafely(backNavigation),
    },
    {
      id: "ui.navigation.forward",
      label: labels.goForward,
      icon: <ArrowRightIcon className="size-4" />,
      scope: "global",
      exposure: "searchable",
      canRun: () =>
        forwardAvailable ? { enabled: true } : { enabled: false, reason: labels.goForward },
      run: () => navigateForwardSafely(backNavigation),
    },
    ...(["light", "dark", "system"] as const).map((mode) => ({
      id: `ui.theme.${mode}` as const,
      label: `${labels.toggleTheme}: ${mode === "light" ? labels.lightTheme : mode === "dark" ? labels.darkTheme : labels.systemTheme}`,
      scope: "global" as const,
      exposure: "searchable" as const,
      run: () => setTheme(mode),
    })),
    {
      id: "ui.account.sign-out",
      label: labels.signOut,
      scope: "global",
      exposure: "searchable",
      canRun: () =>
        signingOut ? { enabled: false, reason: labels.signingOut } : { enabled: true },
      ...(signOutConfirmation ? { confirmation: signOutConfirmation } : {}),
      run: onSignOut,
    },
  ];
  const invoke = useUiActionBindings(shellActions);
  return (
    <ShellKit.Provider
      className="app-shell app-protected-shell"
      sidebarWidth="14rem"
      {...(sidebarOpen === undefined ? {} : { open: sidebarOpen })}
      {...(onSidebarOpenChange ? { onOpenChange: onSidebarOpenChange } : {})}
    >
      <ShellKit.Sidebar
        variant="inset"
        collapsible="icon"
        className="app-shell-sidebar"
        direction={direction}
        label={labels.navigation}
        description={brand}
        railLabels={{ expand: labels.expandNavigation, collapse: labels.collapseNavigation }}
        header={<SidebarBrand brand={brand} {...(brandVersion ? { version: brandVersion } : {})} />}
        headerAction={navigationAction}
        footer={
          <SidebarCollapse
            collapseLabel={labels.collapseNavigation}
            expandLabel={labels.expandNavigation}
            direction={direction}
          />
        }
      >
        {navigation}
        {navigationFooter && (
          <div className="mt-auto" data-slot="shell-sidebar-preferences">
            {navigationFooter}
          </div>
        )}
      </ShellKit.Sidebar>
      <ShellKit.Inset className="app-shell-inset" data-variant="inset">
        <ShellKit.Header
          title={title}
          breadcrumbs={breadcrumbs}
          outlineBreadcrumb
          triggerLabel={labels.toggleNavigation}
          backAction={
            <Group orientation="horizontal" className="shrink-0 items-stretch">
              <ActionKit.Button
                variant="icon"
                appearance="outline"
                action={{
                  label: labels.goBack,
                  icon: <ArrowLeftIcon aria-hidden className="size-4 rtl:rotate-180" />,
                  onAction: () => invoke("ui.navigation.back"),
                }}
              />
              <GroupSeparator />
              <ActionKit.Button
                variant="icon"
                appearance="outline"
                action={{
                  label: labels.goForward,
                  disabled: !forwardAvailable,
                  icon: <ArrowRightIcon aria-hidden className="size-4 rtl:rotate-180" />,
                  onAction: () => invoke("ui.navigation.forward"),
                }}
              />
            </Group>
          }
          actions={
            <ActionKit.Group label={labels.actions}>
              {headerActions}
              <ActionKit.ThemeButton
                value={theme}
                onChange={(mode) => invoke(`ui.theme.${mode}`)}
                variant="icon"
                appearance="outline"
                label={labels.toggleTheme}
                errorMessage={labels.themeError}
                labels={{
                  light: labels.lightTheme,
                  dark: labels.darkTheme,
                  system: labels.systemTheme,
                }}
              />
              <Separator
                orientation="vertical"
                aria-hidden="true"
                className="h-4 self-center"
                data-header-separator="account"
              />
              <ActionKit.AccountMenu
                {...(account?.identity ? { identity: account.identity } : {})}
                {...(account?.href ? { accountHref: account.href } : {})}
                {...(account?.onNavigate
                  ? { onAccountNavigate: account.onNavigate }
                  : account?.documentNavigation
                    ? { onAccountNavigate: navigateAcrossApps }
                    : {})}
                accountLabel={labels.account}
                menuLabel={labels.accountMenu}
                variant="icon"
                appearance="outline"
                errorMessage={labels.signOutError}
                signOut={{
                  label: signingOut ? labels.signingOut : labels.signOut,
                  onAction: () => invoke("ui.account.sign-out", Boolean(signOutConfirmation)),
                  ...(signOutConfirmation ? { confirmation: signOutConfirmation } : {}),
                  disabled: signingOut,
                  destructive: true,
                }}
              />
            </ActionKit.Group>
          }
        />
        <div
          className={
            navigating ? "app-shell-content app-shell-document-pending" : "app-shell-content"
          }
          aria-busy={navigating || undefined}
        >
          {navigating ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <Spinner aria-hidden="true" className="size-4 motion-reduce:animate-none" />
              {labels.loadingNavigation}
            </div>
          ) : (
            children
          )}
        </div>
      </ShellKit.Inset>
    </ShellKit.Provider>
  );
}

export function RoutePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <ShellKit.Section className="app-route-heading">
      <h1>{title}</h1>
      <p>{description}</p>
    </ShellKit.Section>
  );
}
