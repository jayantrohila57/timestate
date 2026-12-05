import { z } from "zod";

export const healthInputSchema = z.object({});

export const healthOutputSchema = z.object({ ok: z.literal(true) });

export type HealthInput = z.infer<typeof healthInputSchema>;
export type HealthOutput = z.infer<typeof healthOutputSchema>;
