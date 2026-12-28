import { defineProcedure } from "@timestate/feature-query-kit";
import {
  deletedSchema,
  folderListSchema,
  folderRecordSchema,
  inputs,
} from "./schema/folder.schema.js";
export const folderCreate = defineProcedure(
  "folder",
  "privateFiles/folderCreate",
  inputs.folderCreate,
  folderRecordSchema,
);
export const folderList = defineProcedure(
  "folder",
  "privateFiles/folderList",
  inputs.folderList,
  folderListSchema,
);
export const folderGet = defineProcedure(
  "folder",
  "privateFiles/folderGet",
  inputs.folderGet,
  folderRecordSchema,
);
export const folderUpdate = defineProcedure(
  "folder",
  "privateFiles/folderUpdate",
  inputs.folderUpdate,
  folderRecordSchema,
);
export const folderDelete = defineProcedure(
  "folder",
  "privateFiles/folderDelete",
  inputs.folderDelete,
  deletedSchema,
);
