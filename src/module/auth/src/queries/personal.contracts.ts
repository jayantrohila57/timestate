import { defineQueryProcedure } from "@timestate/feature-query-kit";

import {
  personalInputs,
  personalProfile,
  personalSessions,
} from "../schema/auth.personal.schema.js";

export const profile = defineQueryProcedure(
  "auth",
  "auth/profile",
  personalInputs.read,
  personalProfile,
);
export const personalSessionList = defineQueryProcedure(
  "auth",
  "auth/personalSessions",
  personalInputs.read,
  personalSessions,
);
