import { folderMutationProcedures } from "./folder.mutation-procedures.js";
import { folderQueryProcedures } from "./folder.query-procedures.js";

export function folderRoutes() {
  return { ...folderQueryProcedures(), ...folderMutationProcedures() };
}
