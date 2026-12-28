import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

export const okInputSchema = z.object({});
export const okProcedureInput = rpcProcedureInput({ body: okInputSchema });

export const okDataSchema = z.object({ ok: z.literal(true) });

export type OkInput = z.infer<typeof okInputSchema>;
export type OkData = z.infer<typeof okDataSchema>;
