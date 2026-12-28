import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { revokedRecord, sessionInputs } from "../schema/session.schema.js";

export const sessionRevoke = defineMutationProcedure(
  "session",
  "admin/sessionRevoke",
  sessionInputs.sessionRevoke,
  revokedRecord,
);

export const sessionsRevoke = defineMutationProcedure(
  "session",
  "admin/sessionsRevoke",
  sessionInputs.sessionsRevoke,
  revokedRecord,
);
