import {
  defineMutationProcedure,
  type QueryScope,
  useKitMutation,
} from "@timestate/feature-query-kit";

import { personalInputs } from "../schema/auth.personal.schema.js";
import { mutationOutput } from "../schema/auth.schema.js";

export const revokeMcpAuthorization = defineMutationProcedure(
  "auth",
  "auth/revokeMcpAuthorization",
  personalInputs.revoke,
  mutationOutput.shape.data,
);
export const useRevokeMcpAuthorization = (scope: QueryScope) =>
  useKitMutation(scope, revokeMcpAuthorization, ["auth", "activity"]);
