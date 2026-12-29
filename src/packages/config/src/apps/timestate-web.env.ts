import { z } from "zod";

import { authAppOriginsSchema } from "../auth-redirect.js";

/** Browser-only Vite environment for @timestate/timestate-web. */
export const webClientEnvSchema = authAppOriginsSchema.extend({
  MODE: z.enum(["development", "production", "test"]),
});

export type WebClientEnv = z.infer<typeof webClientEnvSchema>;

export function parseWebClientEnv(raw: {
  MODE?: string;
  VITE_API_ORIGIN?: string;
  VITE_WEB_ORIGIN?: string;
}): WebClientEnv {
  return webClientEnvSchema.parse(raw);
}
