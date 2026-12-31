import { describe, expect, it } from "vitest";

import { documentDisplayName, explicitDocumentDate } from "./document-display-name.js";

describe("safe document display names", () => {
  it("uses confirmed category only and preserves case of extension", () => {
    expect(documentDisplayName("bank_accounts", "private account 123456.PDF")).toBe(
      "Bank Statement.PDF",
    );
    expect(documentDisplayName("credit_cards", "name.xlsx", "2026-02-28", 2)).toBe(
      "Credit Card Statement - 2026-02-28 (2).xlsx",
    );
  });
  it("never treats freeform dates or impossible dates as evidence", () => {
    expect(explicitDocumentDate("Statement date: 2026-02-30")).toBeUndefined();
    expect(explicitDocumentDate("Transaction date: 2026-01-02\nName: Person")).toBeUndefined();
    expect(
      explicitDocumentDate("Statement date: 2026-01-01\nIssue date: 2026-01-02"),
    ).toBeUndefined();
    expect(explicitDocumentDate("Statement date: 2026-01-02\nAccount: 1234")).toBe("2026-01-02");
    expect(documentDisplayName("cash", "receipt.TXT", "../secret")).toBe("Cash Receipt.TXT");
  });
  it("skips unsupported or ambiguous suffix and bounds collisions", () => {
    expect(documentDisplayName("cash", "file.exe")).toBeUndefined();
    expect(documentDisplayName("cash", "file.txt", undefined, 101)).toBeUndefined();
  });
});
