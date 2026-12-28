import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

export const whoamiInputSchema = z.object({});
export const whoamiProcedureInput = rpcProcedureInput({ body: whoamiInputSchema });

export const whoamiDataSchema = z.object({
  authenticated: z.boolean(),
  userId: z.string().nullable(),
  roles: z.array(z.string()),
});

export type WhoamiData = z.infer<typeof whoamiDataSchema>;
