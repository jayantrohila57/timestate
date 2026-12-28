import { categoryMutationProcedures } from "./category.mutation-procedures.js";
import { categoryQueryProcedures } from "./category.query-procedures.js";

export function categoryRoutes() {
  return { ...categoryQueryProcedures(), ...categoryMutationProcedures() };
}
