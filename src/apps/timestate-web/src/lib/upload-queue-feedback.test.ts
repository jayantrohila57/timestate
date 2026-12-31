import type { UploaderFeedback } from "@timestate/feature-uploader-kit";

import { describe, expect, it } from "vitest";

import { defaultUploaderQueueLabels } from "../../../../feature/uploader-kit/src/uploader-queue.labels.js";
import { formatUploadQueueFeedback } from "./upload-queue-labels";

const feedback = (event: Partial<UploaderFeedback>) =>
  formatUploadQueueFeedback(
    {
      key: "synthetic",
      kind: "fileIssue",
      phase: "notice",
      ...event,
    },
    defaultUploaderQueueLabels,
  );

describe("truthful document import feedback", () => {
  it("distinguishes expected password-required from actual failure", () => {
    const result = feedback({
      outcome: "attention",
      reason: "PASSWORD_REQUIRED",
      name: "test.pdf",
    });
    expect(result.message).toContain("Password required");
    expect(result.message).not.toContain("Failed");
    expect(result.outcome).toBe("attention");
    expect(feedback({ outcome: "error", reason: "transfer_failed" }).message).toContain("Failed");
  });
  it("does not claim a deferred encrypted file completed", () => {
    const result = feedback({ kind: "deferred", outcome: "success", name: "test.pdf" });
    expect(result.message).toContain("Resume processing later");
    expect(result.message).not.toContain("Processing complete");
  });
  it("shows partial password work as pending and all success as complete", () => {
    const partial = feedback({
      kind: "processingComplete",
      outcome: "attention",
      count: 2,
      total: 3,
    });
    expect(partial.message).toContain("Pending processing");
    expect(partial.message).toContain("2 of 3");
    expect(
      feedback({ kind: "processingComplete", outcome: "success", count: 3, total: 3 }).message,
    ).toContain("Processing complete");
  });
});
