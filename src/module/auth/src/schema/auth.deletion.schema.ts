import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

export const ACCOUNT_DELETION_CONFIRMATION = "REQUEST ACCOUNT DELETION";
export const ACCOUNT_DELETION_FRESH_MS = 5 * 60_000;
export const accountDeletionRequestRecord = z.strictObject({
  id: z.string(),
  status: z.enum(["pending", "canceled"]),
  requestedAt: z.iso.datetime(),
  canceledAt: z.iso.datetime().nullable(),
});
export const accountDeletionOverviewRecord = z.strictObject({
  request: accountDeletionRequestRecord.nullable(),
  freshSession: z.boolean(),
  erasureAvailable: z.literal(false),
  inventory: z.strictObject({
    fileRecords: z.number().int().nonnegative(),
    folderRecords: z.number().int().nonnegative(),
    uploadRecords: z.number().int().nonnegative(),
    uploadChunkRecords: z.number().int().nonnegative(),
  }),
});
export type AccountDeletionOverview = z.infer<typeof accountDeletionOverviewRecord>;
export type AccountDeletionRequestRecord = z.infer<typeof accountDeletionRequestRecord>;
export const deletionInputs = {
  read: rpcProcedureInput({ body: z.strictObject({}) }),
  request: rpcProcedureInput({
    body: z.strictObject({ confirmation: z.literal(ACCOUNT_DELETION_CONFIRMATION) }),
  }),
  cancel: rpcProcedureInput({
    params: z.strictObject({ id: z.string().uuid() }),
    body: z.strictObject({}),
  }),
};
