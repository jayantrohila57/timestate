import { defineQueryProcedure } from "@timestate/feature-query-kit";

import {
  uploadInputs,
  uploadList as uploadListSchema,
  uploadRecord,
} from "../schema/upload.schema.js";

export const uploadGet = defineQueryProcedure(
  "upload",
  "library/uploadGet",
  uploadInputs.get,
  uploadRecord,
);

export const uploadList = defineQueryProcedure(
  "upload",
  "library/uploadList",
  uploadInputs.list,
  uploadListSchema,
);
