import { describe, expect, it } from "vitest";

import { defaultDisplayPreferences } from "@timestate/feature-intl";
import { failed } from "@timestate/packages-errors";

import { envelopeFeedbackMessage } from "@/lib/envelope-feedback";

describe("envelopeFeedbackMessage", () => {
  it("prefers non-empty API message", () => {
    expect(
      envelopeFeedbackMessage(defaultDisplayPreferences("en-IN"), {
        status: "failed",
        message: "Server copy",
        data: null,
        error: { code: "AUTH_REJECTED" },
      }),
    ).toBe("Server copy");
  });

  it("localizes known error codes", () => {
    expect(
      envelopeFeedbackMessage(
        defaultDisplayPreferences("hi-IN"),
        failed("", { code: "AUTH_REJECTED" }),
      ),
    ).toContain("साइन");
  });
});
