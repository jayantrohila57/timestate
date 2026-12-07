import { rpcProcedureInput } from "@timestate/packages-errors";
import { z } from "zod";
import { type BankActionId, bankActionIdSchema } from "../bank.actions.js";

const wiringInvokeSubjectSchema = z
  .object({
    id: z.string().min(1),
    roles: z.array(z.string().min(1)).min(1),
  })
  .strict();

export const bankWiringInvokeProcedureInput = rpcProcedureInput({
  body: z
    .object({
      actionId: bankActionIdSchema,
      executionId: z.string().uuid(),
      targetId: z.string().min(1),
      subject: wiringInvokeSubjectSchema,
    })
    .strict(),
});

export type BankWiringInvokeBody = z.infer<typeof bankWiringInvokeProcedureInput.schema>["body"];

export const bankWiringInvokeDataSchema = z
  .object({
    actionId: bankActionIdSchema,
    executionId: z.string().uuid(),
    targetId: z.string().min(1),
    audited: z.boolean(),
  })
  .strict();

export type BankWiringInvokeData = z.infer<typeof bankWiringInvokeDataSchema>;

export type { BankActionId };
