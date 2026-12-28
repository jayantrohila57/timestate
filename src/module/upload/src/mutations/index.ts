import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";

import { uploadCancel, uploadComplete, uploadInitiate, uploadStage } from "./contracts.js";

export const useUploadInitiateMutation = (scope: QueryScope) =>
  useKitMutation(scope, uploadInitiate, [
    "upload",
    "file",
    "folder",
    "metadata",
    "notifications",
    "activity",
    "stats",
  ]);
export const useUploadStageMutation = (scope: QueryScope) =>
  useKitMutation(scope, uploadStage, [
    "upload",
    "file",
    "folder",
    "metadata",
    "notifications",
    "activity",
    "stats",
  ]);
export const useUploadCompleteMutation = (scope: QueryScope) =>
  useKitMutation(scope, uploadComplete, [
    "upload",
    "file",
    "folder",
    "metadata",
    "notifications",
    "activity",
    "stats",
  ]);
export const useUploadCancelMutation = (scope: QueryScope) =>
  useKitMutation(scope, uploadCancel, [
    "upload",
    "file",
    "folder",
    "metadata",
    "notifications",
    "activity",
    "stats",
  ]);

export * from "./contracts.js";
export * from "./upload-file.js";

export const callUploadInitiate = uploadInitiate.callEnvelope;
export const useUploadInitiate = useUploadInitiateMutation;

export const callUploadStage = uploadStage.callEnvelope;
export const useUploadStage = useUploadStageMutation;

export const callUploadComplete = uploadComplete.callEnvelope;
export const useUploadComplete = useUploadCompleteMutation;

export const callUploadCancel = uploadCancel.callEnvelope;
export const useUploadCancel = useUploadCancelMutation;
