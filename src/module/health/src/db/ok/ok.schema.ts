import { rpcProcedureInput } from "@timestate/packages-errors";
import { z } from "zod";

export const okInputSchema = z.object({});
export const okProcedureInput = rpcProcedureInput({ body: okInputSchema });

export const okDataSchema = z.object({ ok: z.literal(true) });

export type OkInput = z.infer<typeof okInputSchema>;
export type OkData = z.infer<typeof okDataSchema>;
