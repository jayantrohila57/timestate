import { sessionMutationProcedures } from "./session.mutation-procedures.js";
import { sessionQueryProcedures } from "./session.query-procedures.js";

export function sessionAdminRoutes() {
  return { ...sessionQueryProcedures(), ...sessionMutationProcedures() };
}
