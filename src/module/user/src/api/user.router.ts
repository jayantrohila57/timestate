import { userMutationProcedures } from "./user.mutation-procedures.js";
import { userQueryProcedures } from "./user.query-procedures.js";

export function userAdminRoutes() {
  return { ...userQueryProcedures(), ...userMutationProcedures() };
}
