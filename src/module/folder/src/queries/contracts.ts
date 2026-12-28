import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { folderListSchema, folderRecordSchema, inputs } from "../schema/folder.schema.js";

export const folderList = defineQueryProcedure(
  "folder",
  "privateFiles/folderList",
  inputs.folderList,
  folderListSchema,
);

export const folderGet = defineQueryProcedure(
  "folder",
  "privateFiles/folderGet",
  inputs.folderGet,
  folderRecordSchema,
);
