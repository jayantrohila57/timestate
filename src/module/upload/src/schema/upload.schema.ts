import { z } from "zod";

import { maxInlineBytes, params } from "@timestate/module-private-files/schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

export const chunkMaxBytes = 512 * 1024;
export const uploadStatus = z.enum(["initiated", "uploading", "completed", "canceled", "failed"]);
const hash = z.string().regex(/^[0-9a-f]{64}$/u);
const name = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine(
    (v) =>
      !/[\\/]/u.test(v) && [...v].every((c) => c.charCodeAt(0) >= 32) && v !== "." && v !== "..",
    "Invalid file name",
  );
export const initiateBody = z.strictObject({
  idempotencyKey: z.string().trim().min(1).max(100),
  fileName: name,
  mimeType: z.string().min(1).max(200),
  folderId: z.uuid().nullable().optional(),
  totalBytes: z.number().int().positive().max(maxInlineBytes),
  sha256Hex: hash.optional(),
});
const chunkBody = z.strictObject({
  offset: z.number().int().nonnegative().max(maxInlineBytes),
  sha256Hex: hash,
  contentBase64: z
    .string()
    .min(4)
    .max(Math.ceil(chunkMaxBytes / 3) * 4),
});
export const uploadRecord = z.object({
  id: z.uuid(),
  fileName: z.string(),
  mimeType: z.string(),
  folderId: z.uuid().nullable(),
  fileId: z.uuid().nullable(),
  deduplicated: z.boolean().default(false),
  totalBytes: z.number().int(),
  receivedBytes: z.number().int(),
  percentage: z.number().int().min(0).max(100),
  status: uploadStatus,
  sha256Hex: hash.nullable(),
  errorCode: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const uploadList = z.object({
  items: z.array(uploadRecord),
  total: z.number().int().nonnegative(),
  limit: z.number().int(),
  offset: z.number().int(),
});
export const uploadFilter = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
  status: uploadStatus.optional(),
});
const empty = z.strictObject({});
export const uploadInputs = {
  initiate: rpcProcedureInput({ body: initiateBody }),
  stage: rpcProcedureInput({ body: chunkBody, params }),
  complete: rpcProcedureInput({ body: empty, params }),
  cancel: rpcProcedureInput({ body: empty, params }),
  get: rpcProcedureInput({ body: empty, params }),
  list: rpcProcedureInput({ body: empty, query: uploadFilter }),
};
export type InitiateBody = z.infer<typeof initiateBody>;
export type ChunkBody = z.infer<typeof chunkBody>;
export type UploadFilter = z.infer<typeof uploadFilter>;
