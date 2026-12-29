import type { QueryScope } from "@timestate/feature-query-kit";

import { useMutation } from "@tanstack/react-query";

import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { accountDetailsExportRecord, privacyInputs } from "../schema/auth.privacy.schema.js";

export type { AccountDetailsExportRecord } from "../schema/auth.privacy.schema.js";

export const accountDetailsExport = defineQueryProcedure(
  "auth",
  "auth/exportAccountDetails",
  privacyInputs.exportAccountDetails,
  accountDetailsExportRecord,
);

/** Fetch on explicit user request only. No export snapshot in the query cache. */
export function useAccountDetailsExport(scope: QueryScope) {
  return useMutation({
    mutationFn: () => accountDetailsExport.call(scope, { query: {}, params: {}, body: {} }),
    gcTime: 0,
    retry: false,
  });
}
