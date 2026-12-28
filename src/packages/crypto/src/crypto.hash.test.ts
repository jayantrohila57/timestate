import { describe, expect, it } from "vitest";

import { utf8ToBytes } from "./crypto.bytes.js";
import { createSha256, sha256Hex, verifySha256Hex } from "./crypto.hash.js";

describe("sha256", () => {
  it("matches the empty-string digest", () => {
    expect(sha256Hex(new Uint8Array())).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });

  it("matches SHA-256 of abc (openssl / node:crypto)", () => {
    expect(sha256Hex(utf8ToBytes("abc"))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("incremental hashing matches one-shot", () => {
    const parts = [utf8ToBytes("ab"), utf8ToBytes("c")];
    const incremental = createSha256();
    for (const part of parts) {
      incremental.update(part);
    }
    expect(incremental.digestHex()).toBe(sha256Hex(utf8ToBytes("abc")));
  });

  it("verifies hex checksums in constant time path", () => {
    const digest = sha256Hex(utf8ToBytes("payload"));
    expect(verifySha256Hex(utf8ToBytes("payload"), digest)).toBe(true);
    expect(verifySha256Hex(utf8ToBytes("other"), digest)).toBe(false);
  });
});
