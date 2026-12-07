/** Phase 4 dev-only in-process bank fixture — not production API. */
export const BANK_FIXTURE_PATH = "/api/_fixture/banks";

/** oRPC procedure ids mounted on `createBankRouter`. */
export const BANK_PROCEDURES = {
  create: "bank.create",
  list: "bank.list",
} as const;

/** Zod issue messages consumed by web i18n (`validation.*` keys). */
export const BANK_VALIDATION_KEYS = {
  bankNameRequired: "bankNameRequired",
} as const;

export const BANK_NAME_MAX_LENGTH = 200;

export const BANK_ROLES = {
  admin: "admin",
  viewer: "viewer",
} as const;
