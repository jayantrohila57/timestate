import type { UploaderQueueLabelOverrides } from "@timestate/feature-uploader-kit";

/** Localized host presentation copy for the actual upload workflow. */
export type UploadSheetLabels = {
  title: string;
  description: string;
  close: string;
  idle: string;
  minimize: string;
  restore: string;
  progress: string;
  step: (current: number, total: number) => string;
  draft: (count: number) => string;
  queue: UploaderQueueLabelOverrides;
};
