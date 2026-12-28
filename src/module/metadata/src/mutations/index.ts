import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";

import { metadataInspect } from "./contracts.js";

export const useMetadataInspectMutation = (scope: QueryScope) =>
  useKitMutation(scope, metadataInspect, ["metadata", "file", "activity", "stats"]);

export * from "./contracts.js";

export const callMetadataInspect = metadataInspect.callEnvelope;
export const useMetadataInspect = useMetadataInspectMutation;
