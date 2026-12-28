import { defineProcedure } from "@timestate/feature-query-kit";
import { adminSessionsList, revokedRecord, sessionInputs } from "./schema/session.schema.js";
export const sessionsList = defineProcedure(
  "session",
  "admin/sessionsList",
  sessionInputs.sessionsList,
  adminSessionsList,
);
export const sessionRevoke = defineProcedure(
  "session",
  "admin/sessionRevoke",
  sessionInputs.sessionRevoke,
  revokedRecord,
);
export const sessionsRevoke = defineProcedure(
  "session",
  "admin/sessionsRevoke",
  sessionInputs.sessionsRevoke,
  revokedRecord,
);
