import type { DisplayPreferences, SupportedLocale } from "@timestate/feature-intl";
import {
  downloadSchema,
  fileListSchema,
  folderListSchema,
  folderRecordSchema,
  maxInlineBytes,
} from "@timestate/module-private-files/schemas";
import { chunkMaxBytes, uploadRecord } from "@timestate/module-upload/schemas";
import type { z } from "zod";
import { BankApiError, envelopeFeedbackMessage, isEnvelopeSuccess } from "./envelope-feedback";
import { type RpcProcedureInput, timestateRpcCall } from "./timestate-client";
export type FolderList = z.infer<typeof folderListSchema>;
export type FileList = z.infer<typeof fileListSchema>;
export type ListedFile = FileList["items"][number];
export type Folder = FolderList["items"][number];
export type Upload = z.infer<typeof uploadRecord>;
async function call<T>(
  preferences: DisplayPreferences,
  procedure: string,
  input: RpcProcedureInput,
  schema: z.ZodType<T>,
): Promise<T> {
  const envelope = await timestateRpcCall(`privateFiles/${procedure}`, input, preferences);
  if (!isEnvelopeSuccess(envelope))
    throw new BankApiError(
      envelopeFeedbackMessage(preferences, envelope),
      envelope.error?.code ?? "FAILED",
    );
  const result = schema.safeParse(envelope.data);
  if (!result.success) throw new BankApiError("Invalid response data", "INVALID_RESPONSE");
  return result.data;
}
export const filesQueryKey = (
  locale: SupportedLocale,
  userId: string,
  folderId: string | undefined,
  offset: number,
) => ["privateFiles", locale, userId, "files", folderId ?? null, offset] as const;
export const foldersQueryKey = (
  locale: SupportedLocale,
  userId: string,
  folderId: string | undefined,
  offset: number,
) => ["privateFiles", locale, userId, "folders", folderId ?? null, offset] as const;
function filter(folderId: string | undefined, offset: number) {
  return { ...(folderId ? { folderId } : { root: "true" }), offset, limit: 25 };
}
export const fetchFiles = (p: DisplayPreferences, folderId: string | undefined, offset: number) =>
  call(p, "fileList", { body: {}, query: filter(folderId, offset) }, fileListSchema);
export const fetchFolders = (p: DisplayPreferences, folderId: string | undefined, offset: number) =>
  call(p, "folderList", { body: {}, query: filter(folderId, offset) }, folderListSchema);
export const fetchFolder = (p: DisplayPreferences, id: string) =>
  call(p, "folderGet", { body: {}, params: { id } }, folderRecordSchema);
export const createFolder = (p: DisplayPreferences, name: string, parentId: string | undefined) =>
  call(p, "folderCreate", { body: { name, parentId: parentId ?? null } }, folderRecordSchema);
export const downloadFile = (p: DisplayPreferences, id: string) =>
  call(p, "fileDownload", { body: {}, params: { id } }, downloadSchema);
export const cancelUpload = (p: DisplayPreferences, id: string) =>
  call(p, "uploadCancel", { body: {}, params: { id } }, uploadRecord);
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
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function encode(data: ArrayBuffer) {
  const bytes = new Uint8Array(data);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export async function uploadFile(
  p: DisplayPreferences,
  file: File,
  folderId: string | undefined,
  onProgress: (u: Upload) => void,
) {
  if (file.size === 0 || file.size > maxInlineBytes) throw new Error("Choose a file up to 10 MiB");
  const mimeType = mimeByExt[file.name.split(".").at(-1)?.toLowerCase() ?? ""] ?? file.type;
  const sha256Hex = await digest(await file.arrayBuffer());
  const init = await call(
    p,
    "uploadInitiate",
    {
      body: {
        idempotencyKey: crypto.randomUUID(),
        fileName: file.name,
        mimeType,
        folderId: folderId ?? null,
        totalBytes: file.size,
        sha256Hex,
      },
    },
    uploadRecord,
  );
  onProgress(init);
  for (let offset = 0; offset < file.size; offset += chunkMaxBytes) {
    const raw = await file.slice(offset, offset + chunkMaxBytes).arrayBuffer();
    const staged = await call(
      p,
      "uploadStage",
      {
        params: { id: init.id },
        body: { offset, sha256Hex: await digest(raw), contentBase64: encode(raw) },
      },
      uploadRecord,
    );
    onProgress(staged);
  }
  const complete = await call(
    p,
    "uploadComplete",
    { params: { id: init.id }, body: {} },
    uploadRecord,
  );
  onProgress(complete);
  return complete;
}
