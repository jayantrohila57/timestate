import { rpcProcedureInput } from "@timestate/packages-errors";
import { z } from "zod";
import { bankRecordSchema } from "../create/create.schema.js";

export const listBanksInput = rpcProcedureInput({ body: z.strictObject({}) });

export type ListBanksInput = z.infer<typeof listBanksInput.schema>["body"];

export const listBanksDataSchema = z.object({
  items: z.array(bankRecordSchema),
});

export type ListBanksData = z.infer<typeof listBanksDataSchema>;
