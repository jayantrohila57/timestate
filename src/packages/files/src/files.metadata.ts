import type { ByteSource, FileMetadata } from "./files.types.js";

import { toUint8Array } from "./files.convert.js";
import { detectFileType } from "./files.detect.js";
import { extractExtension } from "./files.extension.js";
import { mimeFromExtension } from "./files.mime.js";
import { sanitizeFileName } from "./files.name.js";

export type BuildFileMetadataInput = {
  readonly name: string;
  readonly sizeBytes: number;
  readonly lastModified?: Date | null;
  readonly declaredMimeType?: string | null;
  readonly data?: ByteSource;
};

/** Build metadata; sniffs MIME from bytes when `data` is provided. */
export async function buildFileMetadata(input: BuildFileMetadataInput): Promise<FileMetadata> {
  const name = sanitizeFileName(input.name);
  const extension = extractExtension(name);
  let mimeType = input.declaredMimeType ?? mimeFromExtension(extension);

  if (input.data !== undefined) {
    const detected = await detectFileType(toUint8Array(input.data));
    if (detected !== undefined) {
      mimeType = detected.mime;
    }
  }

  return {
    name,
    extension,
    mimeType,
    sizeBytes: input.sizeBytes,
    lastModified: input.lastModified ?? null,
  };
}
