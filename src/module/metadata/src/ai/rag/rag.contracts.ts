import { z } from "zod";

export const ragSearchInput = z.object({
  query: z.string().trim().min(1).max(500),
  limit: z.number().int().min(1).max(30).default(10),
  fileId: z.string().min(1).max(128).optional(),
});
export const ragChunkSchema = z.object({
  page: z.number().int().positive().nullable(),
  rowStart: z.number().int().positive(),
  rowEnd: z.number().int().positive(),
  content: z.string().min(1).max(1200),
});
export const ragSearchResult = ragChunkSchema.extend({
  fileId: z.string(),
  sourceHash: z.string(),
  ordinal: z.number().int().nonnegative(),
  score: z.number(),
});
export const ragExtractionResult = z.discriminatedUnion("state", [
  z.object({ state: z.literal("completed"), chunks: z.array(ragChunkSchema).min(1).max(2000) }),
  z.object({
    state: z.literal("ocr_required"),
    chunks: z.array(ragChunkSchema).max(2000),
    images: z
      .array(
        z.object({
          page: z.number().int().positive().nullable(),
          mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
          bytes: z
            .instanceof(Uint8Array)
            .refine((bytes) => bytes.byteLength > 0 && bytes.byteLength <= 4 * 1024 * 1024),
        }),
      )
      .min(1)
      .max(12),
  }),
  z.object({ state: z.literal("blocked"), reasonCode: z.string() }),
  z.object({ state: z.literal("failed"), reasonCode: z.string() }),
]);
export type RagChunk = z.infer<typeof ragChunkSchema>;
export type RagExtractionResult = z.infer<typeof ragExtractionResult>;
export type RagSearchInput = z.input<typeof ragSearchInput>;
export type RagSearchResult = z.infer<typeof ragSearchResult>;
