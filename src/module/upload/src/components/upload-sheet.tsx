import type { QueryScope } from "@timestate/feature-query-kit";
import type { UploadSheetLabels } from "./upload-sheet-labels.js";

import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetPopup,
  SheetTitle,
} from "@timestate/packages-ui/components/sheet";

export type { UploadSheetLabels } from "./upload-sheet-labels.js";

export type UploadSheetControllerProps = {
  scope: QueryScope;
  labels: UploadSheetLabels;
  folderId?: string | undefined;
  onRequestClose: () => void;
  onBusyChange: (busy: boolean) => void;
};

/** Lazy route scaffold only. Actual upload form and metadata assignment are deferred. */
export function UploadSheetController({
  scope,
  labels,
  onRequestClose,
}: UploadSheetControllerProps) {
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onRequestClose();
      }}
    >
      <SheetPopup
        side="right"
        variant="inset"
        portalProps={{ dir: "ltr" }}
        dir={scope.preferences.locale === "ur-IN" ? "rtl" : "ltr"}
        closeProps={{ "aria-label": labels.close }}
        className="max-w-lg"
      >
        <SheetHeader>
          <SheetTitle>{labels.title}</SheetTitle>
          <SheetDescription>{labels.description}</SheetDescription>
        </SheetHeader>
      </SheetPopup>
    </Sheet>
  );
}
