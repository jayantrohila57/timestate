import { ChevronDown, Folder, Layers, Tag } from "lucide-react";
import { createContext, type ReactNode, useContext } from "react";

import { Button } from "@timestate/packages-ui/components/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@timestate/packages-ui/components/collapsible";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@timestate/packages-ui/components/tooltip";

import { type ExplorerSidebarGroupId, useExplorerStore } from "../store/index.js";

export const explorerSidebarTitleClass =
  "[font-size:var(--explorer-title-size,10px)] [line-height:var(--explorer-title-line-height,12px)] [font-weight:var(--explorer-title-weight,400)]";
const groupIcons = { views: Layers, folders: Folder, tags: Tag } as const;
const headingClass =
  "[font-size:var(--explorer-title-size,10px)] [line-height:var(--explorer-title-line-height,12px)] font-medium text-muted-foreground";
export const explorerSidebarRowClass = `h-6 w-full min-w-0 justify-start gap-1.5 px-1.5 ${explorerSidebarTitleClass}`;
export const explorerSidebarSelectedClass = "bg-sidebar-accent text-sidebar-accent-foreground";
export const explorerSidebarMutedClass =
  "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50";

export const ExplorerMenuScope = createContext(false);

/** All explorer groups share one controlled COSS disclosure and spacing recipe. */
export function ExplorerSidebarGroup({
  id,
  label,
  children,
}: {
  id: ExplorerSidebarGroupId;
  label: string;
  children: ReactNode;
}) {
  const asideCollapsed = useExplorerStore((state) => state.asideCollapsed);
  const openAsideGroup = useExplorerStore((state) => state.actions.openAsideGroup);
  const open = useExplorerStore((state) => state.sidebarGroups[id]);
  const setOpen = useExplorerStore((state) => state.actions.setSidebarGroupOpen);
  const inMenu = useContext(ExplorerMenuScope);
  if (asideCollapsed && !inMenu) {
    const Icon = groupIcons[id];
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              onClick={() => openAsideGroup(id)}
            />
          }
        >
          <Icon aria-hidden className="size-3.5" />
        </TooltipTrigger>
        <TooltipPopup>{label}</TooltipPopup>
      </Tooltip>
    );
  }
  return (
    <section aria-label={label} data-slot="explorer-sidebar-group" className="pb-1.5">
      <Collapsible open={open} onOpenChange={(value) => setOpen(id, value)}>
        <h3 className="flex h-6 items-center">
          <CollapsibleTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                className="group h-6 w-full justify-between px-1.5"
              />
            }
          >
            <span className={headingClass}>{label}</span>
            <ChevronDown
              aria-hidden
              className="size-3 text-muted-foreground transition-transform group-data-[panel-closed]:-rotate-90"
            />
          </CollapsibleTrigger>
        </h3>
        <CollapsiblePanel>
          <div className="space-y-0.5">{children}</div>
        </CollapsiblePanel>
      </Collapsible>
    </section>
  );
}
