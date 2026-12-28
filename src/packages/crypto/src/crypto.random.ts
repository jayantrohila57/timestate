import { randomBytes } from "node:crypto";

import { bytesToHex } from "./crypto.bytes.js";

const DEFAULT_TOKEN_BYTES = 32;

/** Cryptographically secure opaque token (base64url, no padding). */
export function generateSecureToken(byteLength = DEFAULT_TOKEN_BYTES): string {
  return randomBytes(byteLength).toString("base64url");
}

/** Cryptographically secure random hex string. */
export function generateSecureHex(byteLength = DEFAULT_TOKEN_BYTES): string {
  return bytesToHex(randomBytes(byteLength));
}
