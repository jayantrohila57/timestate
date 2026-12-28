import { fileMutationProcedures } from "./file.mutation-procedures.js";
import { fileQueryProcedures } from "./file.query-procedures.js";

export function fileRoutes() {
  return { ...fileQueryProcedures(), ...fileMutationProcedures() };
}
