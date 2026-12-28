import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { adminSessionsList, sessionInputs } from "../schema/session.schema.js";

export const sessionsList = defineQueryProcedure(
  "session",
  "admin/sessionsList",
  sessionInputs.sessionsList,
  adminSessionsList,
);
