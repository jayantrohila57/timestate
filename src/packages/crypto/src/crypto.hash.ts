import { sha256 } from "@noble/hashes/sha2.js";

import { type ByteInput, bytesToBase64, bytesToHex, toBytes } from "./crypto.bytes.js";
import { secureCompareHex } from "./crypto.compare.js";

export type Sha256Hasher = {
  update(data: ByteInput): Sha256Hasher;
  digest(): Uint8Array;
  digestHex(): string;
  digestBase64(): string;
};

/** SHA-256 digest (32 bytes). */
export function sha256Digest(data: ByteInput): Uint8Array {
  return sha256(toBytes(data));
}

/** Lowercase hex SHA-256 (duplicate file keys, checksums). */
export function sha256Hex(data: ByteInput): string {
  return bytesToHex(sha256Digest(data));
}

/** Base64 SHA-256. */
export function sha256Base64(data: ByteInput): string {
  return bytesToBase64(sha256Digest(data));
}

/** Incremental SHA-256 for large uploads. */
export function createSha256(): Sha256Hasher {
  const ctx = sha256.create();
  return {
    update(data: ByteInput) {
      ctx.update(toBytes(data));
      return this;
    },
    digest() {
      return ctx.digest();
    },
    digestHex() {
      return bytesToHex(ctx.digest());
    },
    digestBase64() {
      return bytesToBase64(ctx.digest());
    },
  };
}

/** Verify buffer matches a lowercase hex checksum. */
export function verifySha256Hex(data: ByteInput, expectedHex: string): boolean {
  return secureCompareHex(sha256Hex(data), expectedHex);
}
