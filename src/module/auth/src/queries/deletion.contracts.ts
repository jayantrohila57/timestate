import type { QueryScope } from "@timestate/feature-query-kit";

import { useQuery } from "@tanstack/react-query";

import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { accountDeletionOverviewRecord, deletionInputs } from "../schema/auth.deletion.schema.js";

export type {
  AccountDeletionOverview,
  AccountDeletionRequestRecord,
} from "../schema/auth.deletion.schema.js";
export const accountDeletion = defineQueryProcedure(
  "auth",
  "auth/accountDeletion",
  deletionInputs.read,
  accountDeletionOverviewRecord,
);
export function useAccountDeletion(scope: QueryScope) {
  return useQuery(accountDeletion.query(scope, { query: {}, params: {}, body: {} }));
}
