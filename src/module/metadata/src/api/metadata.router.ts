import { metadataMutationProcedures } from "./metadata.mutation-procedures.js";
import { metadataQueryProcedures } from "./metadata.query-procedures.js";

export function metadataRoutes() {
  return { ...metadataQueryProcedures(), ...metadataMutationProcedures() };
}
