import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { defineMutationProcedure, invalidateDomains } from "@timestate/feature-query-kit";

import { activityInputs } from "../schema/activity.schema.js";

export const reportPreferenceChange = defineMutationProcedure(
  "activity",
  "activity/reportPreferenceChange",
  activityInputs.reportPreferenceChange,
  z.null(),
);
export const callReportPreferenceChange = reportPreferenceChange.callEnvelope;
export function useReportPreferenceChange(scope: Parameters<typeof callReportPreferenceChange>[0]) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof callReportPreferenceChange>[1]) =>
      callReportPreferenceChange(scope, input),
    retry: false,
    gcTime: 0,
    onSuccess: () => invalidateDomains(client, scope, ["activity", "stats"]),
  });
}
