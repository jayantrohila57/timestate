import { z } from "zod";

/** Vite client env for `@timestate/timestate-web` — validated from `import.meta.env` at startup. */
export const webClientEnvSchema = z.object({
  MODE: z.enum(["development", "production", "test"]),
  VITE_API_ORIGIN: z.url().default("http://localhost:4001"),
});

export type WebClientEnv = z.infer<typeof webClientEnvSchema>;

export function parseWebClientEnv(raw: { MODE?: string; VITE_API_ORIGIN?: string }): WebClientEnv {
  return webClientEnvSchema.parse({
    MODE: raw.MODE,
    VITE_API_ORIGIN: raw.VITE_API_ORIGIN,
  });
}
