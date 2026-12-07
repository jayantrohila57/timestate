import type { BankRecord } from "@timestate/module-bank/schemas";

let banks: BankRecord[] = [
  {
    id: "bank_fixture_seed_1",
    name: "Fixture National Bank",
    ownerId: "fixture-admin",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export function listFixtureBanks(): BankRecord[] {
  return [...banks];
}

export function insertFixtureBank(record: BankRecord): BankRecord {
  banks = [...banks, record];
  return record;
}

/** Test-only reset */
export function resetFixtureBanks(seed: BankRecord[] = []): void {
  banks = [...seed];
}
