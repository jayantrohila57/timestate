import type { LucideIcon } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

import { ChevronDownIcon, Clock3Icon } from "lucide-react";
import { Children, cloneElement, isValidElement, useEffect, useId, useState } from "react";

import { ActionKit } from "@timestate/feature-action-kit";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@timestate/packages-ui/components/collapsible";
import { Popover, PopoverPopup, PopoverTrigger } from "@timestate/packages-ui/components/popover";
import { Separator } from "@timestate/packages-ui/components/separator";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@timestate/packages-ui/components/tooltip";

import { ShellKit, useShellKit } from "./shell-kit.js";
import { useShellTheme } from "./theme.js";

/** Direct link render composition, with no wrapper DOM or replacement navigation. */
function RailLinkTooltip({
  label,
  link,
}: {
  label: string;
  link: ReactElement<{ title?: string | undefined }>;
}) {
  const { open, compact } = useShellKit();
  return (
    <Tooltip disabled={open || compact} disableHoverablePopup>
      <TooltipTrigger render={cloneElement(link, { title: undefined })} delay={200} closeOnClick />
      <TooltipPopup side="inline-end" sideOffset={8}>
        {label}
      </TooltipPopup>
    </Tooltip>
  );
}

function railLinks(children: ReactNode) {
  return Children.map(children, (child) => {
    if (!isValidElement<{ title?: string }>(child) || typeof child.props.title !== "string")
      return child;
    return <RailLinkTooltip label={child.props.title} link={child} />;
  });
}

export function ShellNavGroup({
  label,
  children,
  collapsible = true,
}: {
  label?: string;
  children: ReactNode;
  collapsible?: boolean;
}) {
  const [open, setOpen] = useState(true);
  const { compact, open: sidebarOpen } = useShellKit();
  const iconRail = !(compact || sidebarOpen);

  if (!collapsible)
    return (
      <section className="shell-nav-group" data-slot="sidebar-group" aria-label={label}>
        {label && (
          <div className="shell-nav-group-heading">
            <div
              className="shell-nav-group-trigger pointer-events-none"
              aria-hidden={iconRail || undefined}
            >
              <span className="shell-nav-group-label" data-slot="sidebar-group-label">
                {label}
              </span>
            </div>
            <Separator
              orientation="horizontal"
              aria-hidden="true"
              data-sidebar-separator="group"
              className="shell-nav-group-separator pointer-events-none"
            />
          </div>
        )}
        <div className="shell-nav-group-items">{railLinks(children)}</div>
      </section>
    );
  return (
    <Collapsible
      render={<section className="shell-nav-group" data-slot="sidebar-group" aria-label={label} />}
      open={iconRail || !label || open}
      onOpenChange={(next) => {
        if (!iconRail) setOpen(next);
      }}
    >
      {label && (
        <div className="shell-nav-group-heading">
          <CollapsibleTrigger
            render={
              <Button
                variant="ghost"
                type="button"
                title={iconRail ? undefined : label}
                aria-label={iconRail ? undefined : label}
                aria-hidden={iconRail || undefined}
                disabled={iconRail}
                tabIndex={iconRail ? -1 : undefined}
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
        <div className="shell-nav-group-items">{railLinks(children)}</div>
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
            className="border-b-0 bg-transparent shadow-none"
            breadcrumbs={
              <div className="app-public-brand flex min-w-0 items-center gap-2 text-sm font-semibold">
                <span className="app-shell-brand-icon" aria-hidden="true">
                  <Clock3Icon aria-hidden className="size-4" />
                </span>
                <span>{brand}</span>
              </div>
            }
            actions={<PublicThemeAction labels={themeLabels} />}
          >
            <Separator
              orientation="vertical"
              aria-hidden="true"
              data-public-header-divider="true"
              className="hidden md:block"
            />
          </ShellKit.Header>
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
  highlights = [],
  footer,
  children,
}: {
  title: string;
  description: string;
  highlights?: readonly { icon: LucideIcon; title: string; description: string }[];
  footer?: { notice: string; security?: string; copyright?: string; actions?: ReactNode };
  children: ReactNode;
}) {
  return (
    <section className="app-public-split grid min-h-0 w-full flex-1 grid-cols-1 grid-rows-[auto_1px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] md:grid-rows-1">
      <div className="grid min-w-0 grid-rows-[minmax(0,1fr)_auto] items-center justify-items-start gap-6 bg-background p-6 text-start md:p-10">
        <div className="w-full max-w-md space-y-6" data-public-intro="true">
          <div className="space-y-2">
            <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
          {highlights.length > 0 && (
            <ul className="space-y-4">
              {highlights.map(({ icon: Icon, title, description }) => (
                <li key={title} className="flex items-start gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground">
                    <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-sm font-medium">{title}</h2>
                    <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        {footer && (
          <footer
            className="w-full max-w-md space-y-1 text-xs leading-relaxed text-muted-foreground"
            data-public-intro-footer="true"
          >
            <p>{footer.notice}</p>
            {footer.actions && (
              <div className="flex flex-wrap items-center gap-2">{footer.actions}</div>
            )}
            {footer.security && <p>{footer.security}</p>}
            {footer.copyright && <p>{footer.copyright}</p>}
          </footer>
        )}
      </div>
      <Separator
        orientation="vertical"
        className="hidden self-stretch md:block"
        aria-hidden="true"
      />
      <Separator orientation="horizontal" className="md:hidden" aria-hidden="true" />
      <div
        className="grid min-h-0 min-w-0 place-items-center bg-sidebar p-6 md:p-8"
        data-public-right-surface="sidebar"
      >
        <div data-public-route-outlet="true" className="w-full min-w-0 max-w-[22.5rem]">
          {children}
        </div>
      </div>
    </section>
  );
}
export function PublicHomeActions({
  primaryAction,
  navigation,
  localeNavigation,
}: {
  primaryAction: ReactNode;
  navigation: ReactNode;
  localeNavigation: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col items-center gap-3 text-center">
      {primaryAction}
      <div className="app-public-links text-xs">{navigation}</div>
      <div className="app-public-locales text-xs">{localeNavigation}</div>
    </div>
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
  const { compact, open: sidebarOpen } = useShellKit();
  const iconRail = !(compact || sidebarOpen);
  const [previewOpen, setPreviewOpen] = useState(false);
  useEffect(() => {
    if (!iconRail) setPreviewOpen(false);
  }, [iconRail]);
  if (iconRail) {
    return (
      <div className="shell-nav-expandable">
        <Popover open={previewOpen} onOpenChange={setPreviewOpen}>
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                aria-label={label}
                data-active-child={pinned ? "true" : undefined}
                className="shell-nav-disclosure"
              />
            }
          >
            <ShellNavIcon icon={icon} />
            <span className="shell-nav-label">{label}</span>
            {indicators}
          </PopoverTrigger>
          <PopoverPopup
            side="inline-end"
            align="start"
            sideOffset={8}
            tooltipStyle
            className="w-max min-w-36 max-w-[min(18rem,calc(100vw-4rem))]"
            aria-label={label}
            initialFocus={(interaction) => interaction === "keyboard" || interaction === "touch"}
            onClickCapture={(event) => {
              if (
                event.button === 0 &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey &&
                event.target instanceof Element &&
                event.target.closest("a[href]")
              )
                setPreviewOpen(false);
            }}
          >
            <p className="px-2 py-1 text-xs font-medium text-muted-foreground">{label}</p>
            <div className="shell-nav-preview-links shell-nav-group-items">{children}</div>
          </PopoverPopup>
        </Popover>
      </div>
    );
  }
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
        <div className="shell-nav-group shell-nav-children">{railLinks(children)}</div>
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
