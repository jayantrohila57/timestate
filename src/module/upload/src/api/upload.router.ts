import { workflowRoutes } from "../workflow/import-workflow.api.js";
import { uploadMutationProcedures } from "./upload.mutation-procedures.js";
import { uploadQueryProcedures } from "./upload.query-procedures.js";

export function uploadRoutes() {
  return { ...uploadQueryProcedures(), ...uploadMutationProcedures(), ...workflowRoutes() };
}
