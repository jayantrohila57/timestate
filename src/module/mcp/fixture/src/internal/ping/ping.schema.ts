import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

export const pingInputSchema = z.object({});
export const pingProcedureInput = rpcProcedureInput({ body: pingInputSchema });

export const pingDataSchema = z.object({
  pong: z.literal(true),
});

export type PingData = z.infer<typeof pingDataSchema>;
