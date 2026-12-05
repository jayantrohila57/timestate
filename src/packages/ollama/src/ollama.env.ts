import { z } from "zod";

export const ollamaBaseUrlSchema = z
  .string()
  .url()
  .transform((url) => url.replace(/\/$/, ""));
