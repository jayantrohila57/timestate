import { z } from "zod";

/** Vite client env for `@timestate/timestate-console` — validated from `import.meta.env` at startup. */
export const consoleClientEnvSchema = z.object({
  MODE: z.enum(["development", "production", "test"]),
  VITE_API_ORIGIN: z.url().default("http://localhost:4001"),
});

export type ConsoleClientEnv = z.infer<typeof consoleClientEnvSchema>;

export function parseConsoleClientEnv(raw: {
  MODE?: string;
  VITE_API_ORIGIN?: string;
}): ConsoleClientEnv {
  return consoleClientEnvSchema.parse({
    MODE: raw.MODE,
    VITE_API_ORIGIN: raw.VITE_API_ORIGIN,
  });
}
