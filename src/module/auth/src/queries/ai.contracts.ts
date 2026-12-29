import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { aiInputs, aiPreferenceRecord, aiUsageRecord } from "../schema/auth.ai.schema.js";

export const aiPreference = defineQueryProcedure(
  "auth",
  "auth/aiPreference",
  aiInputs.read,
  aiPreferenceRecord,
);
export const aiUsage = defineQueryProcedure("auth", "auth/aiUsage", aiInputs.read, aiUsageRecord);
