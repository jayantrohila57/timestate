import type { UploadSheetLabels } from "./upload-sheet-labels.js";

import { UploaderQueueLayout } from "@timestate/feature-uploader-kit/queue";
import { FileType, getFileType } from "@timestate/packages-ui/components/file-type";

export type { UploadSheetLabels } from "./upload-sheet-labels.js";

/** Real transfer/workflow presentation, preserving the host’s approved COSS sheet geometry. */
export function UploadSheetController({
  labels,
  direction,
  onViewFiles,
  onViewImportHistory,
}: {
  labels: UploadSheetLabels;
  direction: "ltr" | "rtl";
  onViewFiles: (batchId: string) => void;
  onViewImportHistory: (batchId: string) => void;
}) {
  return (
    <UploaderQueueLayout
      onViewFiles={onViewFiles}
      onViewImportHistory={onViewImportHistory}
      title={labels.title}
      description={labels.description}
      labels={labels.queue}
      idleLabel={labels.idle}
      sheetProps={{
        variant: "inset",
        motion: "gentle",
        dir: direction,
        portalProps: { dir: "ltr", keepMounted: true },
      }}
      sheetClassName="max-w-xl"
      renderFileIcon={({ name, mimeType }) => {
        const type = getFileType(name);
        return (
          <FileType
            type={type === "empty" && mimeType ? getFileType(mimeType) : type}
            size="sm"
            className="[--file-type-size:2.25rem]"
          />
        );
      }}
      closeLabel={labels.close}
      minimizeLabel={labels.minimize}
      restoreLabel={labels.restore}
      progressLabel={labels.progress}
      stepLabel={labels.step}
      draftLabel={labels.draft}
    />
  );
}
