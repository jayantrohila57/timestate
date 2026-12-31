import { UploadIcon } from "lucide-react";

import { Button } from "@timestate/packages-ui/components/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@timestate/packages-ui/components/tooltip";

/** Keep the lightweight trigger independent of lazy sheet code. */
export function UploadHeaderAction({
  label,
  open,
  onOpen,
}: {
  label: string;
  open: boolean;
  onOpen: () => void;
}) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      aria-label={label}
      title={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
    >
      <UploadIcon aria-hidden />
    </Button>
  );
}

/** Sidebar intake action; no dependency on the lazy sheet. */
export function UploadSidebarAction({
  label,
  open,
  collapsed,
  onOpen,
}: {
  label: string;
  open: boolean;
  collapsed: boolean;
  onOpen: () => void;
}) {
  const action = (
    <Button
      type="button"
      size={collapsed ? "icon-lg" : "lg"}
      variant="default"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
      className={
        collapsed
          ? "size-8 justify-center p-0 [&_svg]:mx-0"
          : "w-full min-w-0 justify-start gap-2 overflow-hidden px-2.5 font-semibold [&_svg]:mx-0"
      }
    >
      <UploadIcon aria-hidden className="size-4" />
      <span className={collapsed ? "sr-only" : "app-shell-upload-label"}>{label}</span>
    </Button>
  );
  return (
    <div className="flex h-10 items-center justify-center sm:h-9">
      <Tooltip disabled={!collapsed} disableHoverablePopup>
        <TooltipTrigger render={action} delay={200} closeOnClick />
        <TooltipPopup side="inline-end" sideOffset={8}>
          {label}
        </TooltipPopup>
      </Tooltip>
    </div>
  );
}
