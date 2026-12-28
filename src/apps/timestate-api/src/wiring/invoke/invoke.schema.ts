import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages/errors";

const actionId = z.enum(["create.folder", "list.folder"]);
const subject = z.strictObject({ id: z.string().min(1), roles: z.array(z.string().min(1)).min(1) });
export const invokeProcedureInput = rpcProcedureInput({
  body: z.strictObject({ actionId, executionId: z.uuid(), targetId: z.string().min(1), subject }),
});
export type InvokeBody = z.infer<typeof invokeProcedureInput.schema>["body"];
export const invokeDataSchema = z.strictObject({
  actionId,
  executionId: z.uuid(),
  targetId: z.string().min(1),
  audited: z.boolean(),
});
export type InvokeData = z.infer<typeof invokeDataSchema>;
