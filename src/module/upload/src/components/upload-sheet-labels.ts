/** Presentation copy for the route scaffold; actual upload controls are deferred. */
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
};
