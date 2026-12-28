import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { deletedSchema, folderRecordSchema, inputs } from "../schema/folder.schema.js";

export const folderCreate = defineMutationProcedure(
  "folder",
  "privateFiles/folderCreate",
  inputs.folderCreate,
  folderRecordSchema,
);

export const folderUpdate = defineMutationProcedure(
  "folder",
  "privateFiles/folderUpdate",
  inputs.folderUpdate,
  folderRecordSchema,
);

export const folderDelete = defineMutationProcedure(
  "folder",
  "privateFiles/folderDelete",
  inputs.folderDelete,
  deletedSchema,
);
