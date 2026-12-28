import { describe, expect, it } from "vitest";

import { utf8ToBytes } from "./crypto.bytes.js";
import { hmacSha256Hex, verifyHmacSha256 } from "./crypto.hmac.js";

describe("hmacSha256", () => {
  it("matches HMAC-SHA256 test vector (node:crypto)", () => {
    const key = new Uint8Array(20).fill(0x0b);
    const data = utf8ToBytes("Hi There");
    expect(hmacSha256Hex(key, data)).toBe(
      "b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7",
    );
  });

  it("verifies hex and byte signatures", () => {
    const key = utf8ToBytes("secret");
    const message = utf8ToBytes("message");
    const tag = hmacSha256Hex(key, message);
    expect(verifyHmacSha256(key, message, tag)).toBe(true);
    expect(verifyHmacSha256(key, message, "00".repeat(32))).toBe(false);
  });
});
