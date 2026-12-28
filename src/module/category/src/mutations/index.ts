import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { categorySet } from "../client-contracts.js";
export const useCategorySetMutation = (scope: QueryScope) =>
  useKitMutation(scope, categorySet, ["category", "file", "activity", "stats"]);
