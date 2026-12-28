import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { metadataInput, metadataRecord } from "../schema/metadata.schema.js";

export const metadataGet = defineQueryProcedure(
  "metadata",
  "library/metadataGet",
  metadataInput,
  metadataRecord,
);
