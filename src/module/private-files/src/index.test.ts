import { describe, expect, it } from "vitest";

import { buildPrivateObjectKey } from "./core/private-files.service.js";

describe("private-files module", () => {
  it("builds stable owner-scoped object keys", () => {
    expect(buildPrivateObjectKey("user-1", "file-1", "doc.pdf")).toBe(
      "users/user-1/files/file-1/object",
    );
    expect(buildPrivateObjectKey("user-1", "file-1", "renamed.pdf")).toBe(
      "users/user-1/files/file-1/object",
    );
  });
});
