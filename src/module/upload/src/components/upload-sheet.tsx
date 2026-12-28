import type { QueryScope } from "@timestate/feature-query-kit";
import type { UploadSheetLabels } from "./upload-sheet-labels.js";

import { SheetDescription, SheetHeader, SheetTitle } from "@timestate/packages-ui/components/sheet";

export type { UploadSheetLabels } from "./upload-sheet-labels.js";

export type UploadSheetControllerProps = {
  scope: QueryScope;
  labels: UploadSheetLabels;
  folderId?: string | undefined;
  onRequestClose: () => void;
  onBusyChange: (busy: boolean) => void;
};

/** Lazy route scaffold only. Actual upload form and metadata assignment are deferred. */
export function UploadSheetController({ labels }: UploadSheetControllerProps) {
  return (
    <SheetHeader>
      <SheetTitle>{labels.title}</SheetTitle>
      <SheetDescription>{labels.description}</SheetDescription>
    </SheetHeader>
  );
}
