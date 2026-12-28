import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { downloadSchema, fileListSchema, fileRecordSchema, inputs } from "../schema/file.schema.js";

export const fileList = defineQueryProcedure(
  "file",
  "privateFiles/fileList",
  inputs.fileList,
  fileListSchema,
);

export const fileGet = defineQueryProcedure(
  "file",
  "privateFiles/fileGet",
  inputs.fileGet,
  fileRecordSchema,
);

export const fileDownload = defineQueryProcedure(
  "file",
  "privateFiles/fileDownload",
  inputs.fileDownload,
  downloadSchema,
);
