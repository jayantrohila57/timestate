import type { ByteSource, DetectedFileType } from "./files.types.js";

import { fileTypeFromBuffer } from "file-type";

import { toUint8Array } from "./files.convert.js";

/**
 * Detect type from magic bytes. Needs the first ~4–12+ bytes; pass a full buffer or prefix.
 */
export async function detectFileType(data: ByteSource): Promise<DetectedFileType | undefined> {
  const detected = await fileTypeFromBuffer(toUint8Array(data));
  if (detected === undefined) {
    return undefined;
  }
  return { ext: detected.ext, mime: detected.mime };
}
