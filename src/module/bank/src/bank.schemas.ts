/** Browser-safe bank contract exports (Zod + types + validation keys only). */
export {
  BANK_FIXTURE_PATH,
  BANK_NAME_MAX_LENGTH,
  BANK_VALIDATION_KEYS,
} from "./bank.constants.js";
export {
  type BankCreateBody,
  type BankRecord,
  bankCreateBodySchema,
  bankNameSchema,
  bankRecordSchema,
} from "./create/create.schema.js";
export { type ListBanksData, listBanksDataSchema } from "./list/list.schema.js";
