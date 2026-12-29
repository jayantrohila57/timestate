import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { authProvidersOutput, emptyInput, sessionOutput } from "../schema/auth.schema.js";

export const session = defineQueryProcedure(
  "auth",
  "auth/session",
  emptyInput,
  sessionOutput.shape.data,
);

export const authProviders = defineQueryProcedure(
  "auth",
  "auth/providers",
  emptyInput,
  authProvidersOutput.shape.data,
);
