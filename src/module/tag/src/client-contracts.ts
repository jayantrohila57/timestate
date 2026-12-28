import { defineProcedure } from "@timestate/feature-query-kit";
import { deletedSchema } from "@timestate/module-private-files/schemas";
import { fileTagsRecord, listTagsRecord, tagRecord, taxonomyInputs } from "./schema/tag.schema.js";
export const tagsList = defineProcedure(
  "tag",
  "privateFiles/tagsList",
  taxonomyInputs.tagsList,
  listTagsRecord,
);
export const tagsCreate = defineProcedure(
  "tag",
  "privateFiles/tagsCreate",
  taxonomyInputs.tagsCreate,
  tagRecord,
);
export const tagsUpdate = defineProcedure(
  "tag",
  "privateFiles/tagsUpdate",
  taxonomyInputs.tagsUpdate,
  tagRecord,
);
export const tagsDelete = defineProcedure(
  "tag",
  "privateFiles/tagsDelete",
  taxonomyInputs.tagsDelete,
  deletedSchema,
);
export const fileTagsGet = defineProcedure(
  "tag",
  "privateFiles/fileTagsGet",
  taxonomyInputs.fileTagsGet,
  fileTagsRecord,
);
export const fileTagsSet = defineProcedure(
  "tag",
  "privateFiles/fileTagsSet",
  taxonomyInputs.fileTagsSet,
  fileTagsRecord,
);
