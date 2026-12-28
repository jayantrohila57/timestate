import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { uploadCancel, uploadComplete, uploadInitiate, uploadStage } from "../client-contracts.js";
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
