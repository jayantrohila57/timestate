import { describe, expect, it } from "vitest";

import { FILE_VALIDATION_CODE } from "./files.constants.js";
import { hasMimeMismatch, validateUploadedFile } from "./files.validation.js";

const PNG_BYTES = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
);

describe("hasMimeMismatch", () => {
  it("flags declared vs detected mismatch", () => {
    expect(hasMimeMismatch("image/jpeg", "image/png")).toBe(true);
    expect(hasMimeMismatch("image/png", "image/png")).toBe(false);
  });
});

describe("validateUploadedFile", () => {
  it("rejects oversize files", async () => {
    const result = await validateUploadedFile({
      fileName: "a.png",
      sizeBytes: 100,
      policy: { maxSizeBytes: 10 },
    });
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.issues[0]?.code).toBe(FILE_VALIDATION_CODE.tooLarge);
    }
  });

  it("rejects MIME mismatch when bytes provided", async () => {
    const result = await validateUploadedFile({
      fileName: "a.png",
      sizeBytes: PNG_BYTES.byteLength,
      declaredMimeType: "image/jpeg",
      data: PNG_BYTES,
      policy: { maxSizeBytes: 1024 },
    });
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.issues.some((i) => i.code === FILE_VALIDATION_CODE.mimeMismatch)).toBe(true);
    }
  });
});
