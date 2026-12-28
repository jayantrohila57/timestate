import { defineProcedure } from "@timestate/feature-query-kit";
import {
  uploadInputs,
  uploadList as uploadListSchema,
  uploadRecord,
} from "./schema/upload.schema.js";
export const uploadInitiate = defineProcedure(
  "upload",
  "privateFiles/uploadInitiate",
  uploadInputs.initiate,
  uploadRecord,
);
export const uploadStage = defineProcedure(
  "upload",
  "privateFiles/uploadStage",
  uploadInputs.stage,
  uploadRecord,
);
export const uploadComplete = defineProcedure(
  "upload",
  "privateFiles/uploadComplete",
  uploadInputs.complete,
  uploadRecord,
);
export const uploadCancel = defineProcedure(
  "upload",
  "privateFiles/uploadCancel",
  uploadInputs.cancel,
  uploadRecord,
);
export const uploadGet = defineProcedure(
  "upload",
  "privateFiles/uploadGet",
  uploadInputs.get,
  uploadRecord,
);
export const uploadList = defineProcedure(
  "upload",
  "privateFiles/uploadList",
  uploadInputs.list,
  uploadListSchema,
);
