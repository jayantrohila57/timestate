import { auditQueryProcedures } from "./audit.query-procedures.js";

export function auditRoutes() {
  return { ...auditQueryProcedures() };
}
