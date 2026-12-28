import {
  detectFileType,
  extractExtension,
  type FileValidationResult,
} from "@timestate/packages-files";

import { maxInlineBytes } from "../schema/private-files.schema.js";

const mimeByExtension = {
  pdf: ["application/pdf"],
  xls: ["application/vnd.ms-excel"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  csv: ["text/csv", "application/csv", "text/plain", "application/vnd.ms-excel"],
  txt: ["text/plain"],
  jpeg: ["image/jpeg"],
  jpg: ["image/jpeg"],
  png: ["image/png"],
  webp: ["image/webp"],
  tiff: ["image/tiff"],
  tif: ["image/tiff"],
  bmp: ["image/bmp", "image/x-ms-bmp"],
  gif: ["image/gif"],
} as const;
type Extension = keyof typeof mimeByExtension;
export type DocumentKind =
  | "pdf"
  | "xls"
  | "xlsx"
  | "csv"
  | "txt"
  | "jpeg"
  | "png"
  | "webp"
  | "tiff"
  | "bmp"
  | "gif";

export function fileKind(fileName: string): DocumentKind | undefined {
  const extension = extractExtension(fileName);
  if (!Object.hasOwn(mimeByExtension, extension)) return undefined;
  return extension === "jpg" ? "jpeg" : extension === "tif" ? "tiff" : (extension as DocumentKind);
}
export function isOle(bytes: Uint8Array) {
  return [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1].every((byte, i) => bytes[i] === byte);
}
export function validText(bytes: Uint8Array): string | undefined {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if ([...text].some((char) => char.charCodeAt(0) < 32 && !["\n", "\r", "\t"].includes(char)))
      return undefined;
    return text;
  } catch {
    return undefined;
  }
}
export function supportedDeclaredFile(fileName: string, declaredMimeType: string): boolean {
  const extension = extractExtension(fileName);
  const mime = declaredMimeType.toLowerCase().trim().split(";")[0] ?? "";
  const allowed = Object.hasOwn(mimeByExtension, extension)
    ? (mimeByExtension[extension as Extension] as readonly string[])
    : undefined;
  return allowed?.includes(mime) ?? false;
}
export async function validateStatementFormat(input: {
  fileName: string;
  declaredMimeType: string;
  body: Uint8Array;
}): Promise<FileValidationResult> {
  const reject = (message: string): FileValidationResult => ({
    valid: false,
    issues: [{ code: "FILE_VALIDATION_FAILED", message }],
  });
  const extension = extractExtension(input.fileName);
  const mime = input.declaredMimeType.toLowerCase().trim().split(";")[0] ?? "";
  const allowed = Object.hasOwn(mimeByExtension, extension)
    ? (mimeByExtension[extension as Extension] as readonly string[])
    : undefined;
  const kind = fileKind(input.fileName);
  if (!(allowed && kind && allowed.includes(mime)))
    return reject("File extension and declared MIME are not a supported match");
  const bytes = input.body;
  if (bytes.length === 0 || bytes.length > maxInlineBytes)
    return reject("File size is outside the supported range");
  let detected: Awaited<ReturnType<typeof detectFileType>>;
  try {
    detected = await detectFileType(bytes);
  } catch {
    return reject("File header could not be validated");
  }
  if (kind === "txt" || kind === "csv") {
    if (detected || validText(bytes) === undefined)
      return reject("Text file must contain valid UTF-8 text");
    return { valid: true };
  }
  if (kind === "xls" || kind === "xlsx") {
    // OLE may be a binary workbook or an encrypted OOXML candidate; do not claim content confirmation.
    if (isOle(bytes)) return { valid: true };
    return kind === "xlsx" && detected?.ext === "xlsx"
      ? { valid: true }
      : reject("Workbook signature not confirmed");
  }
  const actual =
    detected?.ext === "jpg" ? "jpeg" : detected?.ext === "tif" ? "tiff" : detected?.ext;
  return actual === kind ? { valid: true } : reject("File signature does not match extension");
}
