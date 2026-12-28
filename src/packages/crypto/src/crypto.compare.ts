import { timingSafeEqual } from "node:crypto";

import { type ByteInput, hexToBytes, toBytes } from "./crypto.bytes.js";

/** Constant-time compare for equal-length byte buffers. */
export function secureCompare(a: ByteInput, b: ByteInput): boolean {
  const left = toBytes(a);
  const right = toBytes(b);
  if (left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}

/** Constant-time compare for lowercase hex strings of the same length. */
export function secureCompareHex(a: string, b: string): boolean {
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  if (left.length !== right.length || left.length % 2 !== 0) {
    return false;
  }
  return secureCompare(hexToBytes(left), hexToBytes(right));
}

/** Constant-time compare for UTF-8 strings (equal byte length only). */
export function secureCompareStrings(a: string, b: string): boolean {
  return secureCompare(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}
