import type { Readable } from "node:stream";

import { DEFAULT_CHUNK_SIZE_BYTES } from "./files.constants.js";

/** Read a Node stream in fixed-size chunks (memory-safe). */
export async function* readStreamChunks(
  stream: Readable,
  chunkSize: number = DEFAULT_CHUNK_SIZE_BYTES,
): AsyncGenerator<Uint8Array> {
  if (chunkSize <= 0) {
    throw new RangeError("chunkSize must be positive");
  }

  for await (const chunk of stream) {
    if (typeof chunk === "string") {
      yield new TextEncoder().encode(chunk);
      continue;
    }
    const bytes = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
    if (bytes.byteLength <= chunkSize) {
      yield bytes;
      continue;
    }
    for (let offset = 0; offset < bytes.byteLength; offset += chunkSize) {
      yield bytes.subarray(offset, offset + chunkSize);
    }
  }
}
