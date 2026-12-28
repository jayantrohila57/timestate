import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { fileTagsSet, tagsCreate, tagsDelete, tagsUpdate } from "../client-contracts.js";
export const useTagsCreateMutation = (scope: QueryScope) =>
  useKitMutation(scope, tagsCreate, ["tag", "file", "activity", "stats"]);
export const useTagsUpdateMutation = (scope: QueryScope) =>
  useKitMutation(scope, tagsUpdate, ["tag", "file", "activity", "stats"]);
export const useTagsDeleteMutation = (scope: QueryScope) =>
  useKitMutation(scope, tagsDelete, ["tag", "file", "activity", "stats"]);
export const useFileTagsSetMutation = (scope: QueryScope) =>
  useKitMutation(scope, fileTagsSet, ["tag", "file", "activity", "stats"]);
