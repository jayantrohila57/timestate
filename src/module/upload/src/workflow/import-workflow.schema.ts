import { z } from "zod";

import { knownCategories } from "@timestate/module-private-files/schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

import { initiateBody, uploadStatus } from "../schema/upload.schema.js";

export const workflowItemStatus = z.enum([
  "waiting_upload",
  "waiting_processing",
  "queued",
  "running",
  "completed",
  "failed",
  "blocked",
  "needs_password",
  "canceled",
]);
export const workflowStage = z.enum(["upload", "verifying", "metadata", "extracting", "indexing"]);
export const workflowJournalEntry = z.object({
  id: z.uuid(),
  stage: workflowStage,
  status: z.enum([
    "running",
    "completed",
    "failed",
    "blocked",
    "needs_password",
    "canceled",
    "skipped",
  ]),
  timestamp: z.iso.datetime(),
  attempt: z.number().int().nonnegative(),
  attemptId: z.uuid().nullable(),
  substep: z.string().nullable(),
  reasonCode: z.string().nullable(),
  startedAt: z.iso.datetime().nullable(),
  endedAt: z.iso.datetime().nullable(),
  durationMs: z.number().int().nonnegative().nullable(),
});
export const workflowItemRecord = z.object({
  id: z.uuid(),
  uploadId: z.uuid(),
  clientFileId: z.uuid().nullable().optional(),
  fileId: z.uuid().nullable(),
  deduplicated: z.boolean().optional(),
  folderId: z.uuid().nullable().optional(),
  folderName: z.string().nullable().optional(),
  category: z.enum(knownCategories).nullable().optional(),
  classificationReason: z.string().nullable().optional(),
  organizationReason: z.string().nullable().optional(),
  pageCount: z.number().int().positive().optional(),
  aiUsage: z
    .array(
      z.object({
        provider: z.string(),
        model: z.string(),
        operation: z.string(),
        module: z.string(),
        calls: z.number().int().nonnegative(),
        inputTokens: z.number().int().nonnegative().nullable(),
        outputTokens: z.number().int().nonnegative().nullable(),
        embeddingTokens: z.number().int().nonnegative().nullable(),
      }),
    )
    .optional(),
  fileName: z.string(),
  mimeType: z.string(),
  encryption: z.enum(["encrypted", "unencrypted", "unknown"]).optional(),
  journal: z.array(workflowJournalEntry).default([]),
  status: workflowItemStatus,
  stage: workflowStage,
  attempts: z.number().int().nonnegative(),
  reasonCode: z.string().nullable(),
  chunkCount: z.number().int().nonnegative().nullable(),
  indexedChunkSummaries: z
    .array(
      z.object({
        ordinal: z.number().int().nonnegative(),
        sourcePage: z.number().int().positive().nullable(),
        rowStart: z.number().int().positive(),
        rowEnd: z.number().int().positive(),
      }),
    )
    .max(20)
    .optional(),
  uploadStatus,
  totalBytes: z.number().int().positive(),
  receivedBytes: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const workflowBatchRecord = z.object({
  id: z.uuid(),
  status: z.enum([
    "pending",
    "waiting_processing",
    "running",
    "completed",
    "partial",
    "failed",
    "blocked",
    "needs_password",
    "canceled",
  ]),
  processingStartedAt: z.iso.datetime().nullable().default(null),
  processingStarted: z.boolean().default(false),
  total: z.number().int().positive(),
  finished: z.number().int().nonnegative(),
  items: z.array(workflowItemRecord),
  createdAt: z.iso.datetime(),
});
export const workflowBatchList = z.object({
  items: z.array(workflowBatchRecord),
  total: z.number().int().nonnegative(),
  limit: z.number().int(),
  offset: z.number().int(),
  nextCursor: z.uuid().nullable().optional(),
});
const empty = z.strictObject({});
export const batchParams = z.strictObject({ id: z.uuid() });
export const itemParams = z.strictObject({ id: z.uuid(), itemId: z.uuid() });
const key = z.string().trim().min(1).max(100);
export const fileIntent = initiateBody
  .omit({ idempotencyKey: true })
  .extend({ clientFileId: z.uuid(), sha256Hex: initiateBody.shape.sha256Hex.unwrap() });
const createBody = z.union([
  z.strictObject({
    idempotencyKey: key,
    uploadIds: z
      .array(z.uuid())
      .min(1)
      .max(20)
      .refine((ids) => new Set(ids).size === ids.length, "Upload IDs must be unique"),
  }),
  z.strictObject({
    idempotencyKey: key,
    files: z
      .array(fileIntent)
      .min(1)
      .max(20)
      .refine(
        (items) => new Set(items.map((item) => item.clientFileId)).size === items.length,
        "File intent IDs must be unique",
      ),
  }),
]);
export const workflowFilter = z
  .strictObject({
    limit: z.coerce.number().int().min(1).max(25).default(10),
    offset: z.coerce.number().int().min(0).max(1000000).default(0),
    unresolved: z.enum(["true"]).optional(),
    cursor: z.uuid().optional(),
    q: z.string().trim().min(1).max(200).optional(),
    status: workflowBatchRecord.shape.status.optional(),
    createdFrom: z.iso.date().optional(),
    createdTo: z.iso.date().optional(),
  })
  .refine(
    (value) => !(value.createdFrom && value.createdTo) || value.createdFrom <= value.createdTo,
    "Invalid date range",
  );
export const workflowInputs = {
  create: rpcProcedureInput({ body: createBody }),
  get: rpcProcedureInput({ body: empty, params: batchParams }),
  list: rpcProcedureInput({ body: empty, query: workflowFilter }),
  process: rpcProcedureInput({ body: empty, params: batchParams }),
  retryItem: rpcProcedureInput({ body: empty, params: itemParams }),
  cancelItem: rpcProcedureInput({ body: empty, params: itemParams }),
  cancelBatch: rpcProcedureInput({ body: empty, params: batchParams }),
  password: rpcProcedureInput({
    body: z.strictObject({ password: z.string().min(1).max(256).meta({ writeOnly: true }) }),
    params: itemParams,
  }),
};
export type CreateWorkflowBody = z.infer<typeof createBody>;
export type WorkflowFilter = z.infer<typeof workflowFilter>;
export type WorkflowItemStatus = z.infer<typeof workflowItemStatus>;
export type WorkflowStage = z.infer<typeof workflowStage>;
