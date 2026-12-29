import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { aiInputs, aiPreferenceRecord } from "../schema/auth.ai.schema.js";

export const updateAiPreference = defineMutationProcedure(
  "auth",
  "auth/updateAiPreference",
  aiInputs.update,
  aiPreferenceRecord,
);

export const updateAiCredential = defineMutationProcedure(
  "auth",
  "auth/updateAiCredential",
  aiInputs.credential,
  aiPreferenceRecord,
);
