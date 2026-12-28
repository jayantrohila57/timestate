import { defineProcedure } from "@timestate/feature-query-kit";
import { metadataInput, metadataRecord } from "./schema/metadata.schema.js";
export const metadataGet = defineProcedure(
  "metadata",
  "privateFiles/metadataGet",
  metadataInput,
  metadataRecord,
);
export const metadataInspect = defineProcedure(
  "metadata",
  "privateFiles/metadataInspect",
  metadataInput,
  metadataRecord,
);
