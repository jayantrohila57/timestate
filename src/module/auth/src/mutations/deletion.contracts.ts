import {
  defineMutationProcedure,
  type QueryScope,
  useKitMutation,
} from "@timestate/feature-query-kit";

import { accountDeletionRequestRecord, deletionInputs } from "../schema/auth.deletion.schema.js";

export const requestAccountDeletion = defineMutationProcedure(
  "auth",
  "auth/requestAccountDeletion",
  deletionInputs.request,
  accountDeletionRequestRecord,
);
export const cancelAccountDeletion = defineMutationProcedure(
  "auth",
  "auth/cancelAccountDeletion",
  deletionInputs.cancel,
  accountDeletionRequestRecord,
);
export const useRequestAccountDeletion = (scope: QueryScope) =>
  useKitMutation(scope, requestAccountDeletion, ["auth", "activity"]);
export const useCancelAccountDeletion = (scope: QueryScope) =>
  useKitMutation(scope, cancelAccountDeletion, ["auth", "activity"]);
