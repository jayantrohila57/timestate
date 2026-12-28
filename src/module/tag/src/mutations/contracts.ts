import { defineMutationProcedure } from "@timestate/feature-query-kit";
import { deletedSchema } from "@timestate/module-private-files/schemas";

import { fileTagsRecord, tagRecord, taxonomyInputs } from "../schema/tag.schema.js";

export const tagsCreate = defineMutationProcedure(
  "tag",
  "privateFiles/tagsCreate",
  taxonomyInputs.tagsCreate,
  tagRecord,
);

export const tagsUpdate = defineMutationProcedure(
  "tag",
  "privateFiles/tagsUpdate",
  taxonomyInputs.tagsUpdate,
  tagRecord,
);

export const tagsDelete = defineMutationProcedure(
  "tag",
  "privateFiles/tagsDelete",
  taxonomyInputs.tagsDelete,
  deletedSchema,
);

export const fileTagsSet = defineMutationProcedure(
  "tag",
  "privateFiles/fileTagsSet",
  taxonomyInputs.fileTagsSet,
  fileTagsRecord,
);
