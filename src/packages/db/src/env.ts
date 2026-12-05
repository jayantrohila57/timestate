import { z } from "zod";

export const databaseUrlSchema = z
  .string()
  .url()
  .refine((url) => url.startsWith("postgres://") || url.startsWith("postgresql://"), {
    message: "DATABASE_URL must be a PostgreSQL connection URL",
  });

export type DatabaseUrl = z.infer<typeof databaseUrlSchema>;
