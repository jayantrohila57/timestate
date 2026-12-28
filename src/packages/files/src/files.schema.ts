import { z } from "zod";

import { DEFAULT_CHUNK_SIZE_BYTES } from "./files.constants.js";

export const fileNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .refine((name) => !(name.includes("/") || name.includes("\\")), {
    message: "File name must not contain path separators",
  });

export const fileSizeBytesSchema = z.number().int().nonnegative().finite();

export const uploadedFilePolicySchema = z.object({
  maxSizeBytes: fileSizeBytesSchema,
  allowedMimeTypes: z.array(z.string().min(1)).optional(),
  allowedExtensions: z.array(z.string().min(1)).optional(),
});

export const chunkSizeSchema = z
  .number()
  .int()
  .positive()
  .max(16 * 1024 * 1024)
  .default(DEFAULT_CHUNK_SIZE_BYTES);
