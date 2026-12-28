import { defineMutationProcedure } from "@timestate/feature-query-kit";
import { deletedSchema } from "@timestate/module-private-files/schemas";

import { fileTagsRecord, tagRecord, taxonomyInputs } from "../schema/tag.schema.js";

export const tagsCreate = defineMutationProcedure(
  "tag",
  "library/tagsCreate",
  taxonomyInputs.tagsCreate,
  tagRecord,
);

export const tagsUpdate = defineMutationProcedure(
  "tag",
  "library/tagsUpdate",
  taxonomyInputs.tagsUpdate,
  tagRecord,
);

export const tagsDelete = defineMutationProcedure(
  "tag",
  "library/tagsDelete",
  taxonomyInputs.tagsDelete,
  deletedSchema,
);

export const fileTagsSet = defineMutationProcedure(
  "tag",
  "library/fileTagsSet",
  taxonomyInputs.fileTagsSet,
  fileTagsRecord,
);
