import type { ApiHostRuntime } from "../types/api-host.types.js";

import {
  createLocalMagicLinkSender,
  createResendMagicLinkSender,
  createTimestateAuth,
} from "@timestate/feature-auth";
import {
  createObjectStorageService,
  createVercelBlobObjectStorageService,
} from "@timestate/feature-object-storage";
import { timestateApiBrowserOrigins, timestateApiEnv } from "@timestate/packages-config";
import { closeDb, createDb } from "@timestate/packages-db";
import { createLogger } from "@timestate/packages-logger";
import { createOllamaClient } from "@timestate/packages-ollama";
import { createS3Client } from "@timestate/packages-storage";

import { tracedObjectStorage } from "./api-host.storage-traced.js";

export type CreateApiHostRuntimeOptions = {
  rootDir: string;
  serviceName?: "timestate-api" | "timestate-jobs";
  onAuthSessionCreated?: (userId: string) => Promise<void>;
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
  const env =
    process.env["VERCEL"] === "1"
      ? timestateApiEnv.schema.parse(process.env)
      : timestateApiEnv.load({ rootDir: options.rootDir });
  const logger = createLogger({
    name: options.serviceName ?? "timestate-api",
    level: env.LOG_LEVEL,
  });
  const database = createDb({
    connectionString: env.DATABASE_URL,
    ...(env.VERCEL === "1"
      ? { pool: { max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 } }
      : {}),
  });
  const s3 = createS3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: true,
  });
  const rawObjectStorage =
    env.OBJECT_STORAGE_PROVIDER === "blob"
      ? createVercelBlobObjectStorageService({
          storeId: env.BLOB_STORE_ID,
          token: env.BLOB_READ_WRITE_TOKEN,
        })
      : createObjectStorageService({ client: s3, bucket: env.S3_BUCKET });
  const objectStorage = tracedObjectStorage(rawObjectStorage, env.OBJECT_STORAGE_PROVIDER);
  const ollama = createOllamaClient({ baseUrl: env.OLLAMA_BASE_URL });

  if (env.OBJECT_STORAGE_PROVIDER === "s3")
    void objectStorage.ensureBucket().then(
      () => logger.info({ bucket: env.S3_BUCKET }, "object storage bucket ready"),
      (err: unknown) =>
        logger.warn({ err, bucket: env.S3_BUCKET }, "object storage bucket ensure failed"),
    );

  const auth = createTimestateAuth({
    db: database.db,
    ...(options.onAuthSessionCreated ? { onSessionCreated: options.onAuthSessionCreated } : {}),
    passwordTestMode: env.NODE_ENV === "test",
    ...(env.AUTH_ALPHA_TEST_EMAIL ? { alphaTestEmail: env.AUTH_ALPHA_TEST_EMAIL } : {}),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.BETTER_AUTH_URL, ...timestateApiBrowserOrigins(env)],
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
      : {}),
    ...(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
      ? { github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET } }
      : {}),
    ...(env.NODE_ENV === "development" && env.AUTH_DEV_MAGIC_LINK_EMAIL
      ? {
          sendMagicLink: createLocalMagicLinkSender({
            recipient: env.AUTH_DEV_MAGIC_LINK_EMAIL,
            directory: `${options.rootDir}/.auth-dev-mailbox`,
            authOrigin: env.BETTER_AUTH_URL,
          }),
        }
      : {}),
    ...(env.NODE_ENV === "production" && env.RESEND_API_KEY && env.AUTH_EMAIL_FROM
      ? {
          sendMagicLink: createResendMagicLinkSender({
            apiKey: env.RESEND_API_KEY,
            from: env.AUTH_EMAIL_FROM,
            authOrigin: env.BETTER_AUTH_URL,
          }),
        }
      : {}),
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
