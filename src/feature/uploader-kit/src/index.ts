"use client";

import { UploaderProvider } from "./uploader.provider.js";
import { UploaderLayout } from "./uploader-layout.js";
import { UploaderQueueLayout } from "./uploader-queue.js";
import { UploaderQueueProvider } from "./uploader-queue.provider.js";

export type { UploaderQueueLabelOverrides, UploaderQueueLabels } from "./uploader-queue.labels.js";
export type * from "./uploader-queue.types.js";

export { UploaderProvider, useUploaderKit } from "./uploader.provider.js";
export {
  createUploaderStore,
  type UploaderStore,
  type UploaderVisibility,
  type UploaderWorkStatus,
} from "./uploader.store.js";
export { UploaderLayout, type UploaderLayoutProps } from "./uploader-layout.js";
export {
  createUploaderQueue,
  defaultUploaderLimits,
  hasBrowserTransfer,
  isLocaleSwitchUnsafe,
} from "./uploader-queue.controller.js";
export {
  type UploaderFileIconRenderer,
  type UploaderNavigation,
  UploaderQueueBody,
  UploaderQueueFooter,
  UploaderQueueLayout,
  useUploaderQueueStatus,
} from "./uploader-queue.js";
export {
  UploaderQueueProvider,
  useUploaderLocaleBlocked,
  useUploaderQueue,
} from "./uploader-queue.provider.js";
export const UploaderKit = {
  Provider: UploaderProvider,
  Layout: UploaderLayout,
  QueueProvider: UploaderQueueProvider,
  QueueLayout: UploaderQueueLayout,
};
