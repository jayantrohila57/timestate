import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { emptyInput, sessionOutput } from "../schema/auth.schema.js";

export const session = defineQueryProcedure(
  "auth",
  "auth/session",
  emptyInput,
  sessionOutput.shape.data,
);
