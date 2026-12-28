import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";

import { type ByteInput, bytesToHex, hexToBytes, toBytes } from "./crypto.bytes.js";
import { secureCompare } from "./crypto.compare.js";

/** HMAC-SHA256 tag (32 bytes). */
export function hmacSha256(key: ByteInput, message: ByteInput): Uint8Array {
  return hmac(sha256, toBytes(key), toBytes(message));
}

/** Lowercase hex HMAC-SHA256. */
export function hmacSha256Hex(key: ByteInput, message: ByteInput): string {
  return bytesToHex(hmacSha256(key, message));
}

export type HmacSignatureInput = ByteInput | string;

function signatureToBytes(signature: HmacSignatureInput): Uint8Array {
  if (typeof signature === "string") {
    return hexToBytes(signature.toLowerCase());
  }
  return toBytes(signature);
}

/** Verify HMAC-SHA256 tag (bytes or hex string). */
export function verifyHmacSha256(
  key: ByteInput,
  message: ByteInput,
  signature: HmacSignatureInput,
): boolean {
  return secureCompare(hmacSha256(key, message), signatureToBytes(signature));
}
