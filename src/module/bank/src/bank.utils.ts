import { BANK_ROLES } from "./bank.constants.js";
import type { BankRow } from "./bank.repository.js";
import type { BankRecord } from "./create/create.schema.js";

export function toBankRecord(row: BankRow): BankRecord {
  return {
    id: row.id,
    name: row.name,
    ownerId: row.ownerId,
    createdAt: row.createdAt.toISOString(),
  };
}

export function callerIsAdmin(roles: readonly string[]): boolean {
  return roles.includes(BANK_ROLES.admin);
}
