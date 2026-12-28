import { activityQueryProcedures } from "./activity.query-procedures.js";

export function activityRoutes() {
  return { ...activityQueryProcedures() };
}
