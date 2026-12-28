import type { ByteSource, FileValidationResult, UploadedFilePolicy } from "./files.types.js";

import { FILE_VALIDATION_CODE } from "./files.constants.js";
import { toUint8Array } from "./files.convert.js";
import { detectFileType } from "./files.detect.js";
import { extractExtension, isAllowedExtension } from "./files.extension.js";
import { isAllowedMimeType, normalizeMimeType } from "./files.mime.js";

export function hasMimeMismatch(
  declaredMime: string | null | undefined,
  detectedMime: string | null | undefined,
): boolean {
  if (
    declaredMime === null ||
    declaredMime === undefined ||
    detectedMime === null ||
    detectedMime === undefined
  ) {
    return false;
  }
  const declared = normalizeMimeType(declaredMime);
  const detected = normalizeMimeType(detectedMime);
  if (declared === null || detected === null) {
    return false;
  }
  return declared !== detected;
}

export type ValidateUploadedFileInput = {
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly declaredMimeType?: string | null;
  readonly data?: ByteSource;
  readonly policy: UploadedFilePolicy;
};

export async function validateUploadedFile(
  input: ValidateUploadedFileInput,
): Promise<FileValidationResult> {
  const issues: { code: string; message: string }[] = [];

  if (input.sizeBytes > input.policy.maxSizeBytes) {
    issues.push({
      code: FILE_VALIDATION_CODE.tooLarge,
      message: `File exceeds maximum size of ${input.policy.maxSizeBytes} bytes`,
    });
  }

  const extension = extractExtension(input.fileName);

  if (input.policy.allowedExtensions !== undefined && extension.length > 0) {
    if (!isAllowedExtension(extension, input.policy.allowedExtensions)) {
      issues.push({
        code: FILE_VALIDATION_CODE.extensionNotAllowed,
        message: `Extension .${extension} is not allowed`,
      });
    }
  }

  if (input.policy.allowedMimeTypes !== undefined && input.declaredMimeType != null) {
    if (!isAllowedMimeType(input.declaredMimeType, input.policy.allowedMimeTypes)) {
      issues.push({
        code: FILE_VALIDATION_CODE.mimeNotAllowed,
        message: `MIME type ${input.declaredMimeType} is not allowed`,
      });
    }
  }

  if (input.data !== undefined) {
    const detected = await detectFileType(toUint8Array(input.data));
    if (detected !== undefined && hasMimeMismatch(input.declaredMimeType ?? null, detected.mime)) {
      issues.push({
        code: FILE_VALIDATION_CODE.mimeMismatch,
        message: `Declared MIME does not match detected type (${detected.mime})`,
      });
    }
  }

  if (issues.length > 0) {
    return { valid: false, issues };
  }
  return { valid: true };
}
