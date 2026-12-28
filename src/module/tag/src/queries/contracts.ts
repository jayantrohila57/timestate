import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { fileTagsRecord, listTagsRecord, taxonomyInputs } from "../schema/tag.schema.js";

export const tagsList = defineQueryProcedure(
  "tag",
  "library/tagsList",
  taxonomyInputs.tagsList,
  listTagsRecord,
);

export const fileTagsGet = defineQueryProcedure(
  "tag",
  "library/fileTagsGet",
  taxonomyInputs.fileTagsGet,
  fileTagsRecord,
);
