import { z } from "zod";

import { authAppOriginsSchema, withGatewayOrigins } from "../auth-redirect.js";

/** Browser-only Vite environment for @timestate/timestate-console. */
export const consoleClientEnvSchema = authAppOriginsSchema.extend({
  MODE: z.enum(["development", "production", "test"]),
});

export type ConsoleClientEnv = z.infer<typeof consoleClientEnvSchema>;

export function parseConsoleClientEnv(raw: {
  MODE?: string;
  VITE_GATEWAY_ORIGIN?: string;
  VITE_API_ORIGIN?: string;
  VITE_AUTH_ORIGIN?: string;
  VITE_WEB_ORIGIN?: string;
  VITE_CONSOLE_ORIGIN?: string;
}): ConsoleClientEnv {
  return withGatewayOrigins(consoleClientEnvSchema.parse(raw));
}
