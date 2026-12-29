import { describe, expect, it } from "vitest";

import { summarizeImportNotification } from "./import-workflow.notifications.js";

describe("grouped import notifications", () => {
  const completed = { id: "a", attempts: 1, status: "completed" };
  const password = { id: "b", attempts: 1, status: "needs_password" };
  it("suppresses unfinished batches including rate-limited queued retries", () => {
    expect(summarizeImportNotification([completed, { ...password, status: "queued" }])).toBeNull();
  });
  it("groups terminal statuses with an order-independent deduplication key", () => {
    const result = summarizeImportNotification([completed, password]);
    expect(result?.message).toBe("Import results: 1 completed, 1 need password");
    expect(result?.actionRequired).toBe(true);
    expect(summarizeImportNotification([password, completed])).toEqual(result);
    expect(
      summarizeImportNotification([completed, { ...password, attempts: 2, status: "completed" }])
        ?.fingerprint,
    ).not.toBe(result?.fingerprint);
  });
  it("distinguishes review and ignores earlier attempt journal entries", () => {
    const result = summarizeImportNotification([completed], [{ itemId: "a", attempt: 1 }]);
    expect(result?.message).toBe("Import results: 1 need review");
    expect(result?.actionRequired).toBe(true);
    expect(summarizeImportNotification([completed], [{ itemId: "a", attempt: 0 }])?.message).toBe(
      "Import results: 1 completed",
    );
  });
});
