import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { metadataInspect } from "../client-contracts.js";
export const useMetadataInspectMutation = (scope: QueryScope) =>
  useKitMutation(scope, metadataInspect, ["metadata", "file", "activity", "stats"]);
