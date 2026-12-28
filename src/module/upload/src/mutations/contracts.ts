import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { uploadInputs, uploadRecord } from "../schema/upload.schema.js";

export const uploadInitiate = defineMutationProcedure(
  "upload",
  "privateFiles/uploadInitiate",
  uploadInputs.initiate,
  uploadRecord,
);

export const uploadStage = defineMutationProcedure(
  "upload",
  "privateFiles/uploadStage",
  uploadInputs.stage,
  uploadRecord,
);

export const uploadComplete = defineMutationProcedure(
  "upload",
  "privateFiles/uploadComplete",
  uploadInputs.complete,
  uploadRecord,
);

export const uploadCancel = defineMutationProcedure(
  "upload",
  "privateFiles/uploadCancel",
  uploadInputs.cancel,
  uploadRecord,
);
