import type { UploadSheetLabels } from "./upload-sheet-labels.js";

import { UploaderLayout } from "@timestate/feature-uploader-kit/layout";

export type { UploadSheetLabels } from "./upload-sheet-labels.js";

/** No transfer exists until the real uploader is connected; never fabricate progress or jobs. */
export function UploadSheetController({
  labels,
  direction,
}: {
  labels: UploadSheetLabels;
  direction: "ltr" | "rtl";
}) {
  return (
    <UploaderLayout
      title={labels.title}
      description={labels.description}
      status={{ phase: "idle", label: labels.idle }}
      idleLabel={labels.idle}
      sheetProps={{
        variant: "inset",
        motion: "gentle",
        dir: direction,
        portalProps: { dir: "ltr", keepMounted: true },
      }}
      sheetClassName="max-w-lg"
      headerClassName="[&>div:first-child]:flex [&>div:first-child]:flex-col [&>div:first-child]:gap-2"
      closeLabel={labels.close}
      minimizeLabel={labels.minimize}
      restoreLabel={labels.restore}
      progressLabel={labels.progress}
      stepLabel={labels.step}
      draftLabel={labels.draft}
    />
  );
}
