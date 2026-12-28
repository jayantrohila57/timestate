import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";

import { categorySet } from "./contracts.js";

export const useCategorySetMutation = (scope: QueryScope) =>
  useKitMutation(scope, categorySet, ["category", "file", "activity", "stats"]);

export * from "./contracts.js";

export const callCategorySet = categorySet.callEnvelope;
export const useCategorySet = useCategorySetMutation;
