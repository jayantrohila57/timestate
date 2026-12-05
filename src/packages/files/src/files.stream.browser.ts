import { DEFAULT_CHUNK_SIZE_BYTES } from "./files.constants.js";

/** Read a `Blob` in fixed-size chunks (memory-safe in the browser). */
export async function* readBlobChunks(
  blob: Blob,
  chunkSize: number = DEFAULT_CHUNK_SIZE_BYTES,
): AsyncGenerator<Uint8Array> {
  if (chunkSize <= 0) {
    throw new RangeError("chunkSize must be positive");
  }

  const reader = blob.stream().getReader();
  try {
    let pending = new Uint8Array(0);

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (value === undefined) {
        continue;
      }

      const merged = new Uint8Array(pending.byteLength + value.byteLength);
      merged.set(pending, 0);
      merged.set(value, pending.byteLength);
      pending = merged;

      while (pending.byteLength >= chunkSize) {
        yield pending.subarray(0, chunkSize);
        pending = pending.subarray(chunkSize);
      }
    }

    if (pending.byteLength > 0) {
      yield pending;
    }
  } finally {
    reader.releaseLock();
  }
}
