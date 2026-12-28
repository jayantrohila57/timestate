import { z } from "zod";

import { authAppOriginsSchema, withGatewayOrigins } from "../auth-redirect.js";

/** Browser-only Vite environment for @timestate/timestate-auth. */
export const authClientEnvSchema = authAppOriginsSchema.extend({
  MODE: z.enum(["development", "production", "test"]),
});

export type AuthClientEnv = z.infer<typeof authClientEnvSchema>;

export function parseAuthClientEnv(raw: {
  MODE?: string;
  VITE_GATEWAY_ORIGIN?: string;
  VITE_API_ORIGIN?: string;
  VITE_AUTH_ORIGIN?: string;
  VITE_WEB_ORIGIN?: string;
  VITE_CONSOLE_ORIGIN?: string;
}): AuthClientEnv {
  return withGatewayOrigins(authClientEnvSchema.parse(raw));
}
