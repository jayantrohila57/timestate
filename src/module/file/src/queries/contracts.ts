import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { downloadSchema, fileListSchema, fileRecordSchema, inputs } from "../schema/file.schema.js";

export const fileList = defineQueryProcedure(
  "file",
  "library/fileList",
  inputs.fileList,
  fileListSchema,
);

export const fileGet = defineQueryProcedure(
  "file",
  "library/fileGet",
  inputs.fileGet,
  fileRecordSchema,
);

export const fileDownload = defineQueryProcedure(
  "file",
  "library/fileDownload",
  inputs.fileDownload,
  downloadSchema,
);
