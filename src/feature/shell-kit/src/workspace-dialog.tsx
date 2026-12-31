import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useRef } from "react";

import { Button } from "@timestate/packages-ui/components/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@timestate/packages-ui/components/dialog";
import { ScrollArea } from "@timestate/packages-ui/components/scroll-area";

import { PageHeading } from "./page-heading.js";
import { ShellInset, ShellStaticSidebar } from "./shell-kit.js";

/** Full workspace overlay; the host owns its open state and any future section navigation. */
export function WorkspaceDialog({
  open,
  onOpenChange,
  title,
  description,
  closeLabel,
  navigation,
  children,
  width = "default",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  closeLabel: string;
  width?: "default" | "wide";
  navigation?: ReactNode;
  children?: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup
        bottomStickOnMobile={false}
        closeProps={{ "aria-label": closeLabel }}
        initialFocus={heading}
        className={`h-[86dvh] max-w-none overflow-hidden rounded-xl bg-sidebar max-sm:h-[90dvh] max-sm:w-[calc(100vw-2rem)] ${width === "wide" ? "w-[min(68rem,calc(100vw-2rem))]" : "w-[min(86dvh,calc(100vw-2rem))]"}`}
      >
        <DialogHeader className="shrink-0 gap-1 px-4 py-3 pe-12">
          <DialogTitle ref={heading} tabIndex={-1} className="text-base">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs">{description}</DialogDescription>
        </DialogHeader>
        <div
          data-workspace-dialog-shell="true"
          className="flex min-h-0 min-w-0 flex-1 bg-sidebar max-sm:flex-col"
        >
          {navigation && (
            <ShellStaticSidebar
              label={title}
              className={`${width === "wide" ? "w-[clamp(11rem,25%,15rem)]" : "w-[clamp(4rem,34%,13rem)]"} max-sm:w-full max-sm:max-h-[30dvh]`}
            >
              {navigation}
            </ShellStaticSidebar>
          )}
          <ShellInset
            as="div"
            className={
              navigation
                ? "app-shell-inset min-h-0 min-w-0 max-sm:ms-1.5"
                : "app-shell-inset min-h-0 min-w-0 ms-1.5"
            }
            data-variant="inset"
          >
            <ScrollArea
              className="min-h-0 flex-1"
              scrollFade
              fill
              overscrollContain
              verticalOnly
              data-slot="workspace-dialog-content"
            >
              {children}
            </ScrollArea>
          </ShellInset>
        </div>
      </DialogPopup>
    </Dialog>
  );
}

export function WorkspaceDialogNavItem({
  label,
  icon: Icon,
  active,
  onSelect,
}: {
  label: string;
  icon: LucideIcon;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="shell-nav-disclosure"
      aria-current={active ? "true" : undefined}
      onClick={onSelect}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      <span className="min-w-0 break-words text-start">{label}</span>
    </Button>
  );
}
/** A selected modal page has one stable header and no additional surface/card. */
export function WorkspaceDialogPage({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon?: LucideIcon | undefined;
  children: ReactNode;
}) {
  return (
    <section className="grid min-w-0 gap-4 p-4 sm:p-5" data-slot="workspace-dialog-page">
      <PageHeading
        title={title}
        description={description}
        icon={icon}
        headingLevel={2}
        titleSlot="workspace-dialog-page-title"
        className="workspace-dialog-page-heading"
      />
      <div className="min-w-0 grid gap-3">{children}</div>
    </section>
  );
}

export function WorkspaceDialogNavGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section data-slot="workspace-dialog-nav-group" aria-label={label} className="shell-nav-group">
      <h3 className="px-2 py-1 text-xs font-medium text-muted-foreground">{label}</h3>
      <div className="shell-nav-group-items">{children}</div>
    </section>
  );
}
