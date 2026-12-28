import { z } from "zod";

import { authAppOriginsSchema, withGatewayOrigins } from "../auth-redirect.js";

/** Browser-only Vite environment for @timestate/timestate-web. */
export const webClientEnvSchema = authAppOriginsSchema.extend({
  MODE: z.enum(["development", "production", "test"]),
});

export type WebClientEnv = z.infer<typeof webClientEnvSchema>;

export function parseWebClientEnv(raw: {
  MODE?: string;
  VITE_GATEWAY_ORIGIN?: string;
  VITE_API_ORIGIN?: string;
  VITE_AUTH_ORIGIN?: string;
  VITE_WEB_ORIGIN?: string;
  VITE_CONSOLE_ORIGIN?: string;
}): WebClientEnv {
  return withGatewayOrigins(webClientEnvSchema.parse(raw));
}
