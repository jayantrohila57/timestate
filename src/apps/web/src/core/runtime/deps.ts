import { createTimestateAuth } from "@timestate/feature/auth";
import { createObjectStorageService } from "@timestate/feature/object-storage";
import { closeDb, createDb } from "@timestate/packages/db";
import { createLogger } from "@timestate/packages/logger";
import { createOllamaClient } from "@timestate/packages/ollama";
import { createS3Client } from "@timestate/packages/storage";
import { loadEnv } from "@/core/env/env";
import type { RpcDeps } from "@/core/rpc/rpc-context";

export type AppDeps = RpcDeps;

type AppGlobal = typeof globalThis & {
  __timestateAppDeps?: AppDeps;
  __timestateAppShutdownRegistered?: boolean;
};

function registerShutdown(deps: AppDeps): void {
  const g = globalThis as AppGlobal;
  if (g.__timestateAppShutdownRegistered === true) {
    return;
  }
  g.__timestateAppShutdownRegistered = true;

  const shutdown = (): void => {
    deps.s3.destroy();
    void closeDb(deps.database).finally(() => {
      deps.logger.info("database pool closed");
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

function createDeps(): AppDeps {
  const env = loadEnv();
  const logger = createLogger({ name: "web", level: env.LOG_LEVEL });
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
    trustedOrigins: [env.BETTER_AUTH_URL],
    enableNextCookies: true,
  });

  const deps: AppDeps = { env, logger, database, s3, objectStorage, ollama, auth };
  registerShutdown(deps);
  return deps;
}

/** Singleton deps for Next route handlers (survives dev HMR). */
export function getDeps(): AppDeps {
  const g = globalThis as AppGlobal;
  g.__timestateAppDeps ??= createDeps();
  return g.__timestateAppDeps;
}
