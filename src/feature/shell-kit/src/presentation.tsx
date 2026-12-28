import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { ChevronDownIcon, Clock3Icon } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { ActionKit } from "@timestate/feature-action-kit";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@timestate/packages-ui/components/collapsible";
import { Separator } from "@timestate/packages-ui/components/separator";

import { ShellKit, useShellKit } from "./shell-kit.js";
import { useShellTheme } from "./theme.js";

export function ShellNavGroup({ label, children }: { label?: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);

  return (
    <Collapsible
      render={<section className="shell-nav-group" data-slot="sidebar-group" aria-label={label} />}
      open={!label || open}
      onOpenChange={setOpen}
    >
      {label && (
        <div className="shell-nav-group-heading">
          <CollapsibleTrigger
            render={
              <Button
                variant="ghost"
                type="button"
                title={label}
                aria-label={label}
                className="shell-nav-group-trigger"
              />
            }
          >
            <span className="shell-nav-group-label" data-slot="sidebar-group-label">
              {label}
            </span>
            <ChevronDownIcon
              aria-hidden
              className="shell-nav-group-chevron ms-auto shrink-0"
              data-open={open}
            />
          </CollapsibleTrigger>
          <Separator
            orientation="horizontal"
            aria-hidden="true"
            data-sidebar-separator="group"
            className="shell-nav-group-separator pointer-events-none"
          />
        </div>
      )}
      <CollapsiblePanel keepMounted className="shell-nav-collapsible-panel">
        <div className="shell-nav-group-items">{children}</div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export function ShellNavLink({ children }: { children: ReactNode }) {
  return <div className="shell-nav-single">{children}</div>;
}

type PublicThemeLabels = {
  toggleTheme: string;
  lightTheme: string;
  darkTheme: string;
  systemTheme: string;
  themeError: string;
};

function PublicThemeAction({ labels }: { labels: PublicThemeLabels }) {
  const { theme, setTheme } = useShellTheme();
  return (
    <ActionKit.ThemeButton
      value={theme}
      onChange={setTheme}
      variant="icon"
      appearance="outline"
      label={labels.toggleTheme}
      errorMessage={labels.themeError}
      tooltipPlacement="bottom-end"
      labels={{ light: labels.lightTheme, dark: labels.darkTheme, system: labels.systemTheme }}
    />
  );
}

export function PublicFrame({
  children,
  brand,
  subtitle,
  dark = false,
  themeLabels,
  centerContent = false,
}: {
  children: ReactNode;
  brand?: ReactNode;
  subtitle?: ReactNode;
  dark?: boolean;
  themeLabels?: PublicThemeLabels;
  centerContent?: boolean;
}) {
  if (themeLabels) {
    return (
      <ShellKit.Provider
        className="app-shell app-public-frame app-public-shell"
        data-center-content={centerContent}
      >
        <ShellKit.Inset className="app-shell-inset app-public-inset" data-variant="inset">
          <ShellKit.Header
            showTrigger={false}
            breadcrumbs={
              <div className="app-public-brand flex min-w-0 items-center gap-2 text-sm font-semibold">
                <span className="app-shell-brand-icon" aria-hidden="true">
                  <Clock3Icon aria-hidden className="size-4" />
                </span>
                <span>{brand}</span>
              </div>
            }
            actions={<PublicThemeAction labels={themeLabels} />}
          />
          <div className="app-public-content">{children}</div>
        </ShellKit.Inset>
      </ShellKit.Provider>
    );
  }
  return (
    <div className="app-public-frame" data-dark={dark} data-center-content={centerContent}>
      {(brand || subtitle || themeLabels) && (
        <header className="app-public-header" data-public-theme={Boolean(themeLabels)}>
          <div>{brand}</div>
          <p>{subtitle}</p>
        </header>
      )}
      <main className="app-public-content">{children}</main>
    </div>
  );
}

export function PublicHomeFrame({
  title,
  description,
  primaryAction,
  navigation,
  localeNavigation,
}: {
  title: string;
  description: string;
  primaryAction: ReactNode;
  navigation: ReactNode;
  localeNavigation: ReactNode;
}) {
  return (
    <section className="app-public-home">
      <h1>{title}</h1>
      <p>{description}</p>
      <div className="app-public-primary">{primaryAction}</div>
      <div className="app-public-links">{navigation}</div>
      <div className="app-public-locales">{localeNavigation}</div>
    </section>
  );
}

export function ShellNavIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon aria-hidden className="size-3.5 shrink-0" />;
}

/** Controlled disclosure-only row; it never navigates or receives a route-active highlight. */
export function ShellNavDisclosure({
  label,
  icon,
  open,
  pinned = false,
  onToggle,
  children,
  indicators,
}: {
  label: string;
  icon: LucideIcon;
  open: boolean;
  pinned?: boolean;
  onToggle: () => void;
  children: ReactNode;
  indicators?: ReactNode;
}) {
  return (
    <Collapsible
      open={open}
      onOpenChange={() => {
        if (!pinned) onToggle();
      }}
      className="shell-nav-expandable"
      data-open={open}
    >
      <CollapsibleTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            aria-label={label}
            title={label}
            aria-disabled={pinned || undefined}
            className="shell-nav-disclosure"
          />
        }
      >
        <ShellNavIcon icon={icon} />
        <span className="shell-nav-label">{label}</span>
        {indicators}
        <ChevronDownIcon aria-hidden className="shell-nav-chevron ms-auto shrink-0" />
      </CollapsibleTrigger>
      <CollapsiblePanel keepMounted className="shell-nav-collapsible-panel">
        <div className="shell-nav-group shell-nav-children">{children}</div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export function ShellExpandableNavGroup({
  label,
  toggleLabel = label,
  parentLink,
  children,
  active = false,
  activeChild,
  defaultOpen = true,
  showClosedChildrenInRail = true,
}: {
  label: string;
  toggleLabel?: string;
  parentLink: ReactNode;
  children: ReactNode;
  active?: boolean;
  activeChild?: string | undefined;
  defaultOpen?: boolean;
  showClosedChildrenInRail?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  useEffect(() => {
    if (activeChild) setOpen(true);
  }, [activeChild]);
  const { compact, open: sidebarOpen } = useShellKit();
  const iconRail = !(compact || sidebarOpen);
  return (
    <div className="shell-nav-expandable" data-open={open}>
      <div className="shell-nav-expandable-row" data-active={active}>
        {parentLink}
        <Button
          variant="ghost"
          size="icon-xs"
          type="button"
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={open}
          hidden={iconRail}
          aria-controls={contentId}
          onClick={() => setOpen((value) => !value)}
        >
          <ChevronDownIcon aria-hidden className="shell-nav-chevron" />
        </Button>
      </div>
      <div
        id={contentId}
        className="shell-nav-group shell-nav-children"
        hidden={!(open || (iconRail && showClosedChildrenInRail))}
      >
        {children}
      </div>
    </div>
  );
}

export function SectionFrame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="app-section-panel">
      <header className="app-section-heading">
        <div className="app-section-heading-text">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </header>
      {children}
    </section>
  );
}
