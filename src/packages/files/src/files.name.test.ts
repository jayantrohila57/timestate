import { describe, expect, it } from "vitest";

import { extractExtension } from "./files.extension.js";
import { sanitizeFileName } from "./files.name.js";

describe("sanitizeFileName", () => {
  it("removes path segments and unsafe characters", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("passwd");
    expect(extractExtension("Photo.PNG")).toBe("png");
  });
});
