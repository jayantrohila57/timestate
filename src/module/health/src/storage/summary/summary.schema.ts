import { z } from "zod";

export const summaryInputSchema = z.object({});
export const summaryOutputSchema = z.object({
  ok: z.boolean(),
  component: z.literal("storage"),
});

export type SummaryInput = z.infer<typeof summaryInputSchema>;
export type SummaryOutput = z.infer<typeof summaryOutputSchema>;
