import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { folderListSchema, folderRecordSchema, inputs } from "../schema/folder.schema.js";

export const folderList = defineQueryProcedure(
  "folder",
  "library/folderList",
  inputs.folderList,
  folderListSchema,
);

export const folderGet = defineQueryProcedure(
  "folder",
  "library/folderGet",
  inputs.folderGet,
  folderRecordSchema,
);
