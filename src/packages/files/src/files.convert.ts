import type { ByteSource } from "./files.types.js";

function isArrayBuffer(value: unknown): value is ArrayBuffer {
  return value instanceof ArrayBuffer;
}

function isUint8Array(value: unknown): value is Uint8Array {
  return value instanceof Uint8Array;
}

function isNodeBuffer(value: unknown): value is Buffer {
  return typeof Buffer !== "undefined" && Buffer.isBuffer(value);
}

/** Normalize buffers for detection and hashing (Node + browser). */
export function toUint8Array(source: ByteSource): Uint8Array {
  if (isUint8Array(source)) {
    return source;
  }
  if (isArrayBuffer(source)) {
    return new Uint8Array(source);
  }
  if (isNodeBuffer(source)) {
    return new Uint8Array(source);
  }
  throw new TypeError("Expected Uint8Array, ArrayBuffer, or Buffer");
}

export function toArrayBuffer(source: ByteSource): ArrayBuffer {
  const bytes = toUint8Array(source);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/** Node: Buffer copy. Browser: undefined Buffer — use `toUint8Array` instead. */
export function toBuffer(source: ByteSource): Buffer {
  if (typeof Buffer === "undefined") {
    throw new TypeError("Buffer is not available in this runtime");
  }
  if (isNodeBuffer(source)) {
    return source;
  }
  return Buffer.from(toUint8Array(source));
}

/** Read a browser/File API `Blob` into memory (avoid for large files — prefer `readBlobChunks`). */
export async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}
