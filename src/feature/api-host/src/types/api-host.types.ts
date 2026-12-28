import type { TimestateAuth } from "@timestate/feature-auth";
import type { ObjectStorageService } from "@timestate/feature-object-storage";
import type { TimestateApiEnv } from "@timestate/packages-config";
import type { Database } from "@timestate/packages-db";
import type { Logger } from "@timestate/packages-logger";
import type { OllamaClient } from "@timestate/packages-ollama";
import type { S3Client } from "@timestate/packages-storage";

/** Wired dependencies shared by HTTP listen and per-request RPC context. */
export type ApiHostRuntime = {
  env: TimestateApiEnv;
  logger: Logger;
  database: Database;
  s3: S3Client;
  objectStorage: ObjectStorageService;
  ollama: OllamaClient;
  auth: TimestateAuth;
  /** Register cleanup before DB pool and S3 client shutdown (idempotent hooks only). */
  addShutdownHook(hook: () => void | Promise<void>): void;
};
