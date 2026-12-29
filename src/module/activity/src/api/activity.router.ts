import { activityMutationProcedures } from "./activity.mutation-procedures.js";
import { activityQueryProcedures } from "./activity.query-procedures.js";

export function activityRoutes() {
  return { ...activityQueryProcedures(), ...activityMutationProcedures() };
}
