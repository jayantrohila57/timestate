import { describe, expect, it } from "vitest";

import { documentClassificationCandidates } from "@timestate/module-metadata";

describe("financial classification evidence gate", () => {
  it.each([
    ["Bank Account Statement\nOpening balance", "bank_accounts"],
    ["Statement of Account\nIFSC: TEST00001", "bank_accounts"],
    ["Credit Card Statement\nMinimum amount due", "credit_cards"],
    ["Fixed Deposit Receipt", "deposits"],
    ["Recurring Deposit Statement", "recurring_deposits"],
    ["Home loan agreement", "secured_loans"],
    ["Personal loan agreement", "unsecured_loans"],
    ["Credit line facility", "credit_lines"],
    ["BNPL statement", "bnpl"],
    ["EPFO passbook", "provident_funds"],
    ["NPS statement", "pension_schemes"],
    ["Demat holdings statement", "equity"],
    ["Mutual fund folio", "mutual_funds"],
    ["Contract note", "trading"],
    ["Debenture certificate", "fixed_income"],
    ["National savings certificate", "government_savings"],
    ["Digital gold holdings", "gold_commodities"],
    ["Property sale deed", "real_estate"],
    ["Health insurance policy", "health_insurance"],
    ["Life insurance policy", "life_insurance"],
    ["Motor insurance policy", "motor_insurance"],
    ["Travel insurance policy", "property_travel_insurance"],
    ["UPI payment receipt", "digital_money"],
    ["Cash receipt", "cash"],
    ["NACH mandate", "transfers_mandates"],
  ])("maps %s to only %s", (text, route) => {
    expect(documentClassificationCandidates(text)).toEqual([route]);
  });
  it("does not guess on unsupported or ambiguous text", () => {
    expect(documentClassificationCandidates("Hello, here is a shopping list")).toEqual([]);
    expect(documentClassificationCandidates("Loan agreement with no product description")).toEqual(
      [],
    );
    expect(
      documentClassificationCandidates("Bank Account Statement\nCredit Card Statement"),
    ).toHaveLength(2);
    expect(documentClassificationCandidates(" ".repeat(1700) + "Credit Card Statement")).toEqual(
      [],
    );
  });
});
