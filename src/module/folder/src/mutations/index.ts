import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { folderCreate, folderDelete, folderUpdate } from "../client-contracts.js";
export const useFolderCreateMutation = (scope: QueryScope) =>
  useKitMutation(scope, folderCreate, ["folder", "activity", "stats"]);
export const useFolderUpdateMutation = (scope: QueryScope) =>
  useKitMutation(scope, folderUpdate, ["folder", "file", "activity", "stats"]);
export const useFolderDeleteMutation = (scope: QueryScope) =>
  useKitMutation(scope, folderDelete, ["folder", "file", "activity", "stats"]);
