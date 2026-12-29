import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

const count = z.number().int().nonnegative();
const tokens = count.nullable();
const usageCounts = {
  calls: count,
  inputTokens: tokens,
  outputTokens: tokens,
  embeddingTokens: tokens.optional(),
};
export const aiProviderSchema = z.enum(["ollama", "google", "gateway"]);
export const aiProviderAvailabilitySchema = z.object({
  ollama: z.boolean(),
  google: z.boolean(),
  gateway: z.boolean(),
});
export const aiModelPurposeSchema = z.enum([
  "documentProcessing",
  "summarization",
  "embedding",
  "chat",
  "vision",
]);
const purposeOptions = z.object({
  documentProcessing: z.array(z.string()),
  summarization: z.array(z.string()),
  embedding: z.array(z.string()),
  chat: z.array(z.string()),
  vision: z.array(z.string()),
});
const selectedModels = z.object({
  documentProcessing: z.string(),
  summarization: z.string(),
  embedding: z.string(),
  chat: z.string(),
  vision: z.string(),
});
export const credentialInput = z.object({
  provider: z.enum(["google", "gateway"]),
  apiKey: z
    .string()
    .min(1)
    .max(4096)
    .regex(/^[\x21-\x7e]+$/u)
    .nullable(),
});
export const aiPreferenceRecord = z.object({
  enabled: z.boolean(),
  development: z.boolean().default(true),
  credentials: z
    .array(
      z.object({
        provider: z.enum(["google", "gateway"]),
        configured: z.boolean(),
        developmentFallback: z.boolean(),
        sharedCredential: z.boolean().optional(),
        updatedAt: z.string().nullable(),
      }),
    )
    .default([]),
  modelOptions: purposeOptions.optional(),
  selectedModels: selectedModels.optional(),
  provider: aiProviderSchema.default("ollama"),
  availability: aiProviderAvailabilitySchema.default({
    ollama: true,
    google: false,
    gateway: false,
  }),
});
export const aiUsageRecord = z.object({
  period: z.literal("all_time"),
  allowanceTokens: z.number().int().positive(),
  chargedTokens: count,
  remainingTokens: count,
  reservedTokens: count,
  unknownTokenCalls: count,
  calls: count,
  successful: count,
  failed: count,
  pending: count,
  inputTokens: tokens,
  outputTokens: tokens,
  embeddingTokens: tokens.optional(),
  knownTokenCalls: count,
  elapsedMs: z.number().nonnegative(),
  byModule: z
    .array(
      z.object({ module: z.string(), ...usageCounts, chargedTokens: count, reservedTokens: count }),
    )
    .default([]),
  byModelPurpose: z
    .array(
      z.object({
        provider: z.string(),
        model: z.string(),
        module: z.string(),
        operation: z.string(),
        ...usageCounts,
        embeddingTokens: tokens,
        chargedTokens: count,
        reservedTokens: count,
        successful: count,
        failed: count,
        pending: count,
      }),
    )
    .default([]),
  byModel: z.array(z.object({ provider: z.string(), model: z.string(), ...usageCounts })),
  byOperation: z.array(
    z.object({
      operation: z.enum([
        "document_processing",
        "embedding",
        "search",
        "summarization",
        "chat",
        "ocr",
      ]),
      chargedTokens: count,
      reservedTokens: count,
      ...usageCounts,
    }),
  ),
});
export const aiInputs = {
  read: rpcProcedureInput({ body: z.strictObject({}) }),
  credential: rpcProcedureInput({ body: credentialInput }),
  update: rpcProcedureInput({
    body: z
      .strictObject({
        enabled: z.boolean().optional(),
        provider: aiProviderSchema.optional(),
        modelSelection: z
          .object({
            provider: aiProviderSchema,
            purpose: aiModelPurposeSchema,
            modelId: z.string().min(1).max(120),
          })
          .optional(),
      })
      .refine(
        (body) =>
          body.enabled !== undefined ||
          body.provider !== undefined ||
          body.modelSelection !== undefined,
        "Choose an AI preference to update",
      ),
  }),
};
export type AiPreferenceRecord = z.infer<typeof aiPreferenceRecord>;
export type AiUsageRecord = z.infer<typeof aiUsageRecord>;
