import type { ApiHostRuntime } from "../types/api-host.types.js";

import { createTimestateAuth } from "@timestate/feature-auth";
import { createObjectStorageService } from "@timestate/feature-object-storage";
import { timestateApiBrowserOrigins, timestateApiEnv } from "@timestate/packages-config";
import { closeDb, createDb } from "@timestate/packages-db";
import { createLogger } from "@timestate/packages-logger";
import { createOllamaClient } from "@timestate/packages-ollama";
import { createS3Client } from "@timestate/packages-storage";

export type CreateApiHostRuntimeOptions = {
  rootDir: string;
};

type ApiHostGlobal = typeof globalThis & {
  __timestateApiHostRuntime?: ApiHostRuntime;
  __timestateApiHostShutdownRegistered?: boolean;
};

function registerShutdown(
  runtime: ApiHostRuntime,
  hooks: readonly (() => void | Promise<void>)[],
): void {
  const g = globalThis as ApiHostGlobal;
  if (g.__timestateApiHostShutdownRegistered === true) {
    return;
  }
  g.__timestateApiHostShutdownRegistered = true;

  let shuttingDown = false;
  const shutdown = (): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    void (async () => {
      // Latest registrations (HTTP/queue) stop first; resources remain available until drained.
      for (const hook of [...hooks].reverse()) {
        try {
          await hook();
        } catch (error) {
          runtime.logger.error({ err: error }, "shutdown hook failed");
        }
      }
      runtime.s3.destroy();
      await closeDb(runtime.database);
      runtime.logger.info("database pool closed");
    })().catch((error: unknown) => runtime.logger.error({ err: error }, "runtime shutdown failed"));
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

export function createApiHostRuntime(options: CreateApiHostRuntimeOptions): ApiHostRuntime {
  const env = timestateApiEnv.load({ rootDir: options.rootDir });
  const logger = createLogger({ name: "timestate-api", level: env.LOG_LEVEL });
  const database = createDb({ connectionString: env.DATABASE_URL });
  const s3 = createS3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: true,
  });
  const objectStorage = createObjectStorageService({ client: s3, bucket: env.S3_BUCKET });
  const ollama = createOllamaClient({ baseUrl: env.OLLAMA_BASE_URL });

  void objectStorage.ensureBucket().then(
    () => logger.info({ bucket: env.S3_BUCKET }, "object storage bucket ready"),
    (err: unknown) =>
      logger.warn({ err, bucket: env.S3_BUCKET }, "object storage bucket ensure failed"),
  );

  const auth = createTimestateAuth({
    db: database.db,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.BETTER_AUTH_URL, ...timestateApiBrowserOrigins(env)],
  });

  const shutdownHooks: Array<() => void | Promise<void>> = [];
  const runtime: ApiHostRuntime = {
    env,
    logger,
    database,
    s3,
    objectStorage,
    ollama,
    auth,
    addShutdownHook(hook) {
      shutdownHooks.push(hook);
    },
  };
  registerShutdown(runtime, shutdownHooks);
  return runtime;
}

/** Singleton runtime for the API host (survives dev reload). */
export function getApiHostRuntime(options: CreateApiHostRuntimeOptions): ApiHostRuntime {
  const g = globalThis as ApiHostGlobal;
  g.__timestateApiHostRuntime ??= createApiHostRuntime(options);
  return g.__timestateApiHostRuntime;
}
