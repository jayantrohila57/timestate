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

export const changePersonalPassword = defineMutationProcedure(
  "auth",
  "auth/changePassword",
  personalInputs.changePassword,
  mutationOutput.shape.data,
);
export const revokeOtherPersonalSessions = defineMutationProcedure(
  "auth",
  "auth/revokeOtherSessions",
  personalInputs.revokeOthers,
  mutationOutput.shape.data,
);
