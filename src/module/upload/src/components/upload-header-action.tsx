import { UploadIcon } from "lucide-react";

import { Button } from "@timestate/packages-ui/components/button";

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
