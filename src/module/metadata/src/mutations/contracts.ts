import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { metadataInput, metadataRecord } from "../schema/metadata.schema.js";

export const metadataInspect = defineMutationProcedure(
  "metadata",
  "library/metadataInspect",
  metadataInput,
  metadataRecord,
);
