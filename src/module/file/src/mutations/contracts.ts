import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { deletedSchema, fileRecordSchema, inputs } from "../schema/file.schema.js";

export const fileUpload = defineMutationProcedure(
  "file",
  "library/fileUpload",
  inputs.fileUpload,
  fileRecordSchema,
);

export const fileUpdate = defineMutationProcedure(
  "file",
  "library/fileUpdate",
  inputs.fileUpdate,
  fileRecordSchema,
);

export const fileDelete = defineMutationProcedure(
  "file",
  "library/fileDelete",
  inputs.fileDelete,
  deletedSchema,
);
