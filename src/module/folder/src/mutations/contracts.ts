import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { deletedSchema, folderRecordSchema, inputs } from "../schema/folder.schema.js";

export const folderCreate = defineMutationProcedure(
  "folder",
  "library/folderCreate",
  inputs.folderCreate,
  folderRecordSchema,
);

export const folderUpdate = defineMutationProcedure(
  "folder",
  "library/folderUpdate",
  inputs.folderUpdate,
  folderRecordSchema,
);

export const folderDelete = defineMutationProcedure(
  "folder",
  "library/folderDelete",
  inputs.folderDelete,
  deletedSchema,
);
