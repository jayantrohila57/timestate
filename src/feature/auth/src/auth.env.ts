import { z } from "zod";

export const betterAuthSecretSchema = z
  .string()
  .min(32, "BETTER_AUTH_SECRET must be at least 32 characters");

export const betterAuthUrlSchema = z.url();
