import { rpcProcedureInput } from "@timestate/packages-errors";
import { z } from "zod";
import { BANK_NAME_MAX_LENGTH, BANK_VALIDATION_KEYS } from "../bank.constants.js";

export const bankNameSchema = z
  .string()
  .trim()
  .min(1, BANK_VALIDATION_KEYS.bankNameRequired)
  .max(BANK_NAME_MAX_LENGTH);

export const bankRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  ownerId: z.string().min(1),
  createdAt: z.string().datetime(),
});

export type BankRecord = z.infer<typeof bankRecordSchema>;

export const bankCreateBodySchema = z.object({
  name: bankNameSchema,
});

export type BankCreateBody = z.infer<typeof bankCreateBodySchema>;

export const createBankInput = rpcProcedureInput({
  body: bankCreateBodySchema.strict(),
});

export type CreateBankInput = z.infer<typeof createBankInput.schema>["body"];

export const createBankDataSchema = bankRecordSchema;
