import { describe, expect, it } from "vitest";

import { localizeErrorMessage } from "./intl.localize.js";

describe("localizeErrorMessage", () => {
  it("returns Hindi copy for UNAUTHORIZED", () => {
    expect(localizeErrorMessage({ locale: "hi-IN" }, "UNAUTHORIZED", "Unauthorized")).toBe(
      "जारी रखने के लिए कृपया साइन इन करें।",
    );
  });

  it("returns localized AUTH_REJECTED copy", () => {
    expect(localizeErrorMessage({ locale: "en-IN" }, "AUTH_REJECTED", "rejected")).toContain(
      "Sign-in failed",
    );
  });

  it("keeps fallback for unknown codes", () => {
    expect(localizeErrorMessage({ locale: "en-IN" }, "NOT_FOUND", "Not found")).toBe("Not found");
  });
});
