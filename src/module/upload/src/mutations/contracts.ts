import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { uploadInputs, uploadRecord } from "../schema/upload.schema.js";

export const uploadInitiate = defineMutationProcedure(
  "upload",
  "library/uploadInitiate",
  uploadInputs.initiate,
  uploadRecord,
);

export const uploadStage = defineMutationProcedure(
  "upload",
  "library/uploadStage",
  uploadInputs.stage,
  uploadRecord,
);

export const uploadComplete = defineMutationProcedure(
  "upload",
  "library/uploadComplete",
  uploadInputs.complete,
  uploadRecord,
);

export const uploadCancel = defineMutationProcedure(
  "upload",
  "library/uploadCancel",
  uploadInputs.cancel,
  uploadRecord,
);
