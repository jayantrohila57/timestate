import type { ReactNode } from "react";

import { deviceDateTimeFormatter } from "@timestate/feature-intl";

("use client");

import { Button } from "@timestate/packages-ui/components/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@timestate/packages-ui/components/dialog";
import { Skeleton } from "@timestate/packages-ui/components/skeleton";

export type LibraryFileDetails = {
  fileName: string;
  originalFileName?: string | undefined;
  mimeType: string;
  sizeBytes: number;
  updatedAt: string;
};

export type LibraryFileDetailsLabels = {
  file: string;
  fileDetails: string;
  loading: string;
  error: string;
  size: string;
  bytes: (count: number) => string;
  mimeType: string;
  updated: string;
  close: string;
  originalName?: string;
  restoreOriginalName?: string;
  restoringOriginalName?: string;
};

export function LibraryFileDetailsDialog({
  open,
  onOpenChange,
  status,
  file,
  locale,
  labels,
  onRestoreOriginalName,
  restoringOriginalName = false,
  taxonomy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: "loading" | "error" | "ready";
  file?: LibraryFileDetails | undefined;
  locale: string;
  labels: LibraryFileDetailsLabels;
  onRestoreOriginalName?: (() => void) | undefined;
  restoringOriginalName?: boolean;
  taxonomy?: ReactNode;
}) {
  const visibleFile = status === "ready" ? file : undefined;
  const dir = locale === "ur-IN" ? "rtl" : "ltr";
  const date = visibleFile && new Date(visibleFile.updatedAt);
  const updated =
    date && Number.isFinite(date.getTime())
      ? deviceDateTimeFormatter(locale, { dateStyle: "medium", timeStyle: "short" }).format(date)
      : undefined;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup
        className="max-w-lg rounded-xl"
        showCloseButton={false}
        bottomStickOnMobile={false}
        dir={dir}
      >
        <DialogHeader className="gap-1 p-4 pb-2">
          <DialogTitle className="break-all text-base">
            {visibleFile?.fileName ?? labels.file}
          </DialogTitle>
          <DialogDescription>{labels.fileDetails}</DialogDescription>
        </DialogHeader>
        <DialogPanel className="min-h-24 px-4 py-2">
          {status === "loading" ? (
            <div className="space-y-3" role="status" aria-label={labels.loading}>
              <span className="sr-only">{labels.loading}</span>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : null}
          {status === "error" || (status === "ready" && !visibleFile) ? (
            <p role="status" className="text-sm text-muted-foreground">
              {labels.error}
            </p>
          ) : null}
          {visibleFile ? (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
              {visibleFile.originalFileName && labels.originalName ? (
                <>
                  <dt className="text-muted-foreground">{labels.originalName}</dt>
                  <dd className="break-all">{visibleFile.originalFileName}</dd>
                </>
              ) : null}
              <dt className="text-muted-foreground">{labels.mimeType}</dt>
              <dd className="break-all">{visibleFile.mimeType || "—"}</dd>
              <dt className="text-muted-foreground">{labels.size}</dt>
              <dd>{labels.bytes(visibleFile.sizeBytes)}</dd>
              <dt className="text-muted-foreground">{labels.updated}</dt>
              <dd>{updated ?? "—"}</dd>
            </dl>
          ) : null}
          {visibleFile && taxonomy ? <div className="mt-4 border-t pt-3">{taxonomy}</div> : null}
        </DialogPanel>
        <DialogFooter variant="bare" className="px-4 pb-4 pt-2">
          {visibleFile?.originalFileName && onRestoreOriginalName && labels.restoreOriginalName ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRestoreOriginalName}
              disabled={restoringOriginalName}
            >
              {restoringOriginalName
                ? (labels.restoringOriginalName ?? labels.restoreOriginalName)
                : labels.restoreOriginalName}
            </Button>
          ) : null}
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {labels.close}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
