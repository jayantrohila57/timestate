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
      size="lg"
      variant="outline"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
      className="w-full min-w-0 justify-start gap-2 overflow-hidden px-2 [&_svg]:mx-0"
    >
      <UploadIcon aria-hidden className="size-4" />
      <span className="app-shell-upload-label">{label}</span>
    </Button>
  );
  return collapsed ? (
    <Tooltip>
      <TooltipTrigger render={action} />
      <TooltipPopup side="right">{label}</TooltipPopup>
    </Tooltip>
  ) : (
    action
  );
}
