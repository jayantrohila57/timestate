import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { deletedSchema, fileRecordSchema, inputs } from "../schema/file.schema.js";

export const fileUpload = defineMutationProcedure(
  "file",
  "privateFiles/fileUpload",
  inputs.fileUpload,
  fileRecordSchema,
);

export const fileUpdate = defineMutationProcedure(
  "file",
  "privateFiles/fileUpdate",
  inputs.fileUpdate,
  fileRecordSchema,
);

export const fileDelete = defineMutationProcedure(
  "file",
  "privateFiles/fileDelete",
  inputs.fileDelete,
  deletedSchema,
);
