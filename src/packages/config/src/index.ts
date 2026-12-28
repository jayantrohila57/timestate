export type { LoadAppEnvOptions } from "./config.types.js";

export {
  betterAuthSecretSchema,
  betterAuthUrlSchema,
  type TimestateApiEnv,
  timestateApiBrowserOrigins,
  timestateApiEnv,
  timestateApiEnvSchema,
} from "./apps/timestate-api.env.js";
export {
  type ConsoleClientEnv,
  consoleClientEnvSchema,
  parseConsoleClientEnv,
} from "./apps/timestate-console.env.js";
export {
  parseWebClientEnv,
  type WebClientEnv,
  webClientEnvSchema,
} from "./apps/timestate-web.env.js";
export { type WorkerEnv, workerEnv, workerEnvSchema } from "./apps/timestate-worker.env.js";
export { loadAppEnv } from "./config.client.js";
export { type AppEnv, defineAppEnv } from "./env.manager.js";
