import { z } from "zod";

export const okInputSchema = z.object({});
export const okOutputSchema = z.object({ ok: z.literal(true) });

export type OkInput = z.infer<typeof okInputSchema>;
export type OkOutput = z.infer<typeof okOutputSchema>;
