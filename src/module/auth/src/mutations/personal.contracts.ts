import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { personalInputs } from "../schema/auth.personal.schema.js";
import { mutationOutput } from "../schema/auth.schema.js";

export const updateProfile = defineMutationProcedure(
  "auth",
  "auth/updateProfile",
  personalInputs.update,
  mutationOutput.shape.data,
);
export const revokePersonalSession = defineMutationProcedure(
  "auth",
  "auth/revokePersonalSession",
  personalInputs.revoke,
  mutationOutput.shape.data,
);
