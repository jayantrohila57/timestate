import { tagMutationProcedures } from "./tag.mutation-procedures.js";
import { tagQueryProcedures } from "./tag.query-procedures.js";

export function tagRoutes() {
  return { ...tagQueryProcedures(), ...tagMutationProcedures() };
}
