import { describe, expect, it } from "vitest";

import { detectFileType } from "./files.detect.js";

/** 1×1 PNG (valid file-type sniff). */
const MINI_PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
);

describe("detectFileType", () => {
  it("detects PNG from magic bytes", async () => {
    const detected = await detectFileType(MINI_PNG);
    expect(detected).toEqual({ ext: "png", mime: "image/png" });
  });
});
