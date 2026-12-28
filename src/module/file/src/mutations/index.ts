import type { z } from "zod";
import type { fileRecordSchema } from "../schema/file.schema.js";

import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { updateFile } from "@timestate/module-private-files/schemas";

import { fileDownload, fileGet } from "../queries/contracts.js";
import { fileDelete, fileUpdate, fileUpload } from "./contracts.js";

export const useFileUploadMutation = (scope: QueryScope) =>
  useKitMutation(scope, fileUpload, [
    "file",
    "folder",
    "upload",
    "metadata",
    "notifications",
    "activity",
    "stats",
  ]);
export const useFileUpdateMutation = (scope: QueryScope) =>
  useKitMutation(scope, fileUpdate, ["file", "folder", "activity", "stats"], {
    key: (input) => fileGet.key(scope, { query: {}, params: input.params, body: {} }),
    update: (previous: z.infer<typeof fileRecordSchema> | undefined, input) =>
      previous && updateFile.safeParse(input.body).success && input.body.fileName !== undefined
        ? { ...previous, fileName: input.body.fileName }
        : undefined,
  });
export const useFileDeleteMutation = (scope: QueryScope) =>
  useKitMutation(scope, fileDelete, [
    "file",
    "folder",
    "metadata",
    "category",
    "tag",
    "activity",
    "stats",
  ]);

// Download is a user-triggered retrieval; do not place file bytes in query cache.
export const useFileDownloadMutation = (scope: QueryScope) =>
  useKitMutation(scope, fileDownload, []);

export * from "./contracts.js";

export const callFileUpload = fileUpload.callEnvelope;
export const useFileUpload = useFileUploadMutation;

export const callFileUpdate = fileUpdate.callEnvelope;
export const useFileUpdate = useFileUpdateMutation;

export const callFileDelete = fileDelete.callEnvelope;
export const useFileDelete = useFileDeleteMutation;
