import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";

import { fileTagsSet, tagsCreate, tagsDelete, tagsUpdate } from "./contracts.js";

export const useTagsCreateMutation = (scope: QueryScope) =>
  useKitMutation(scope, tagsCreate, ["tag", "file", "activity", "stats"]);
export const useTagsUpdateMutation = (scope: QueryScope) =>
  useKitMutation(scope, tagsUpdate, ["tag", "file", "activity", "stats"]);
export const useTagsDeleteMutation = (scope: QueryScope) =>
  useKitMutation(scope, tagsDelete, ["tag", "file", "activity", "stats"]);
export const useFileTagsSetMutation = (scope: QueryScope) =>
  useKitMutation(scope, fileTagsSet, ["tag", "file", "activity", "stats"]);

export * from "./contracts.js";

export const callTagCreate = tagsCreate.callEnvelope;
export const useTagCreate = useTagsCreateMutation;

export const callTagUpdate = tagsUpdate.callEnvelope;
export const useTagUpdate = useTagsUpdateMutation;

export const callTagDelete = tagsDelete.callEnvelope;
export const useTagDelete = useTagsDeleteMutation;

export const callFileTagsSet = fileTagsSet.callEnvelope;
export const useFileTagsSet = useFileTagsSetMutation;
