import type { z } from "zod";

import { ApiFailure, type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { maxInlineBytes } from "@timestate/module-private-files/schemas";

import { chunkMaxBytes, type uploadRecord } from "../schema/upload.schema.js";
import { uploadComplete, uploadInitiate, uploadStage } from "./contracts.js";

export type Upload = z.infer<typeof uploadRecord>;
const mimeByExt: Record<string, string> = {
  pdf: "application/pdf",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  txt: "text/plain",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  tif: "image/tiff",
  tiff: "image/tiff",
  bmp: "image/bmp",
  gif: "image/gif",
};
async function digest(data: ArrayBuffer) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function encode(data: ArrayBuffer) {
  const bytes = new Uint8Array(data);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export type UploadFileInput = {
  file: File;
  folderId?: string | undefined;
  onProgress: (upload: Upload) => void;
};
export const uploadFileWorkflow = {
  path: "workflow/uploadFile",
  async callEnvelope(scope: QueryScope, input: UploadFileInput) {
    const { file, folderId, onProgress } = input;
    if (file.size === 0 || file.size > maxInlineBytes)
      throw new ApiFailure("Choose a non-empty file up to 10 MiB.", "failed", "VALIDATION_FAILED");
    const mimeType = mimeByExt[file.name.split(".").at(-1)?.toLowerCase() ?? ""] ?? file.type;
    const initial = await uploadInitiate.call(scope, {
      query: {},
      params: {},
      body: {
        idempotencyKey: crypto.randomUUID(),
        fileName: file.name,
        mimeType,
        folderId: folderId ?? null,
        totalBytes: file.size,
        sha256Hex: await digest(await file.arrayBuffer()),
      },
    });
    onProgress(initial);
    for (let offset = 0; offset < file.size; offset += chunkMaxBytes) {
      const raw = await file.slice(offset, offset + chunkMaxBytes).arrayBuffer();
      const staged = await uploadStage.call(scope, {
        query: {},
        params: { id: initial.id },
        body: { offset, sha256Hex: await digest(raw), contentBase64: encode(raw) },
      });
      onProgress(staged);
    }
    const result = await uploadComplete.callEnvelope(scope, {
      query: {},
      params: { id: initial.id },
      body: {},
    });
    onProgress(result.data);
    return result;
  },
};
export function useUploadFileMutation(scope: QueryScope) {
  return useKitMutation(scope, uploadFileWorkflow, [
    "upload",
    "file",
    "folder",
    "metadata",
    "notifications",
    "activity",
    "stats",
  ]);
}

export const useUploadFile = useUploadFileMutation;
export const callUploadFile = uploadFileWorkflow.callEnvelope;
