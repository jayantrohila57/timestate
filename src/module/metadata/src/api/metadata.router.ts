import { metadataMutationProcedures } from "./metadata.mutation-procedures.js";
import { metadataQueryProcedures } from "./metadata.query-procedures.js";
import { ragSearchProcedure } from "./rag.query-procedure.js";

export function metadataRoutes() {
  return {
    ...metadataQueryProcedures(),
    ...metadataMutationProcedures(),
    ragSearch: ragSearchProcedure(),
  };
}
