import { defineProcedure } from "@timestate/feature-query-kit";
import {
  deletedSchema,
  downloadSchema,
  fileListSchema,
  fileRecordSchema,
  inputs,
} from "./schema/file.schema.js";
export const fileUpload = defineProcedure(
  "file",
  "privateFiles/fileUpload",
  inputs.fileUpload,
  fileRecordSchema,
);
export const fileList = defineProcedure(
  "file",
  "privateFiles/fileList",
  inputs.fileList,
  fileListSchema,
);
export const fileGet = defineProcedure(
  "file",
  "privateFiles/fileGet",
  inputs.fileGet,
  fileRecordSchema,
);
export const fileUpdate = defineProcedure(
  "file",
  "privateFiles/fileUpdate",
  inputs.fileUpdate,
  fileRecordSchema,
);
export const fileDelete = defineProcedure(
  "file",
  "privateFiles/fileDelete",
  inputs.fileDelete,
  deletedSchema,
);
export const fileDownload = defineProcedure(
  "file",
  "privateFiles/fileDownload",
  inputs.fileDownload,
  downloadSchema,
);
