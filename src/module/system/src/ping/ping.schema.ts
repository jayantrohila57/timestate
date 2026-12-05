import { z } from "zod";

export const pingInputSchema = z.object({});

export const pingOutputSchema = z.object({ pong: z.literal(true) });

export type PingInput = z.infer<typeof pingInputSchema>;
export type PingOutput = z.infer<typeof pingOutputSchema>;
