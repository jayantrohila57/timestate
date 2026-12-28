import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { fileDelete, fileUpdate, fileUpload } from "../client-contracts.js";
export const useFileUploadMutation = (scope: QueryScope) =>
  useKitMutation(scope, fileUpload, [
    "file",
    "folder",
    "upload",
    "metadata",
    "notifications",
    "activity",
    "stats",
  ]);
export const useFileUpdateMutation = (scope: QueryScope) =>
  useKitMutation(scope, fileUpdate, ["file", "folder", "activity", "stats"]);
export const useFileDeleteMutation = (scope: QueryScope) =>
  useKitMutation(scope, fileDelete, [
    "file",
    "folder",
    "metadata",
    "category",
    "tag",
    "activity",
    "stats",
  ]);
