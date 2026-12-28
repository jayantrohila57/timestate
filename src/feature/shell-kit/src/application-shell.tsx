import type { ReactNode } from "react";

import { ArrowLeftIcon, PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";

import { ActionKit } from "@timestate/feature-action-kit";
import { Button } from "@timestate/packages-ui/components/button";
import { Separator } from "@timestate/packages-ui/components/separator";
import { Spinner } from "@timestate/packages-ui/components/spinner";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@timestate/packages-ui/components/tooltip";

import { navigateAcrossApps, useDocumentNavigationPending } from "./document-navigation.js";
import { navigateBackSafely, type ShellBackNavigation } from "./safe-back.js";
import { ShellKit, useShellKit } from "./shell-kit.js";
import { useShellTheme } from "./theme.js";

const defaultLabels = {
  navigation: "Main navigation",
  toggleNavigation: "Toggle sidebar",
  collapseNavigation: "Collapse sidebar",
  expandNavigation: "Expand sidebar",
  goBack: "Go back",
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
  brandDescription: string;
  title: string;
  breadcrumbs?: ReactNode;
  navigation: ReactNode;
  backNavigation: ShellBackNavigation;
  navigationFooter?: ReactNode;
  account?: { href: string; roleSummary?: string; documentNavigation?: boolean };
  signingOut: boolean;
  onSignOut: () => void | Promise<void>;
  children: ReactNode;
  labels?: typeof defaultLabels;
  direction?: "ltr" | "rtl";
};

function SidebarBrand({
  brand,
  description,
  collapseLabel,
  expandLabel,
  direction,
}: {
  brand: string;
  description: string;
  collapseLabel: string;
  expandLabel: string;
  direction: "ltr" | "rtl";
}) {
  const { compact, open, sidebarId, setOpen } = useShellKit();
  const Icon = open ? PanelLeftCloseIcon : PanelLeftOpenIcon;
  const toggleLabel = open ? collapseLabel : expandLabel;
  return (
    <div className="app-shell-brand">
      {!compact && (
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
                aria-label={toggleLabel}
                aria-expanded={open}
                aria-controls={sidebarId}
                data-slot="shell-brand-toggle"
                onClick={() => setOpen(!open)}
              />
            }
          >
            <Icon aria-hidden className="size-4 rtl:rotate-180" />
          </TooltipTrigger>
          <TooltipPopup side={direction === "rtl" ? "left" : "right"}>{toggleLabel}</TooltipPopup>
        </Tooltip>
      )}
      <div className="app-shell-brand-copy">
        <span className="app-shell-brand-title">{brand}</span>
        <span className="app-shell-brand-description" title={description}>
          {description}
        </span>
      </div>
    </div>
  );
}

export function ApplicationShell({
  brand,
  brandDescription,
  title,
  breadcrumbs,
  navigation,
  backNavigation,
  navigationFooter,
  account,
  signingOut,
  onSignOut,
  children,
  labels = defaultLabels,
  direction = "ltr",
}: ApplicationShellProps) {
  const { theme, setTheme } = useShellTheme();
  const navigating = useDocumentNavigationPending();

  return (
    <ShellKit.Provider className="app-shell" sidebarWidth="14rem">
      <ShellKit.Sidebar
        variant="inset"
        collapsible="icon"
        className="app-shell-sidebar"
        direction={direction}
        label={labels.navigation}
        description={brand}
        header={
          <SidebarBrand
            brand={brand}
            description={brandDescription}
            collapseLabel={labels.collapseNavigation}
            expandLabel={labels.expandNavigation}
            direction={direction}
          />
        }
        footer={navigationFooter}
      >
        {navigation}
      </ShellKit.Sidebar>
      <ShellKit.Inset className="app-shell-inset" data-variant="inset">
        <ShellKit.Header
          title={title}
          breadcrumbs={breadcrumbs}
          triggerLabel={labels.toggleNavigation}
          backAction={
            <ActionKit.Button
              variant="icon"
              action={{
                label: labels.goBack,
                icon: <ArrowLeftIcon aria-hidden className="size-4 rtl:rotate-180" />,
                onAction: () => navigateBackSafely(backNavigation),
              }}
            />
          }
          actions={
            <ActionKit.Group label={labels.actions}>
              <ActionKit.ThemeButton
                value={theme}
                onChange={setTheme}
                variant="icon"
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
                identity={
                  account?.roleSummary
                    ? { name: labels.account, subtitle: account.roleSummary }
                    : { name: labels.account }
                }
                {...(account ? { accountHref: account.href } : {})}
                {...(account?.documentNavigation ? { onAccountNavigate: navigateAcrossApps } : {})}
                accountLabel={labels.account}
                menuLabel={labels.accountMenu}
                variant="icon"
                errorMessage={labels.signOutError}
                signOut={{
                  label: signingOut ? labels.signingOut : labels.signOut,
                  onAction: onSignOut,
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
