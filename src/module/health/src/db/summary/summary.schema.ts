import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

export const summaryInputSchema = z.object({});
export const summaryProcedureInput = rpcProcedureInput({ body: summaryInputSchema });
export const summaryOutputSchema = z.object({
  ok: z.boolean(),
  component: z.literal("db"),
});

export type SummaryInput = z.infer<typeof summaryInputSchema>;
export type SummaryOutput = z.infer<typeof summaryOutputSchema>;
