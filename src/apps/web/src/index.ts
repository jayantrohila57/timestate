import { RPCHandler } from "@orpc/server/node";
import { createAuthNodeHandler, createTimestateAuth } from "@timestate/feature/auth";
import { createObjectStorageService } from "@timestate/feature/object-storage";
import { closeDb, createDb } from "@timestate/packages/db";
import { createLogger } from "@timestate/packages/logger";
import { createOllamaClient } from "@timestate/packages/ollama";
import { createS3Client } from "@timestate/packages/storage";
import { appRouter } from "@/app-router.js";
import { loadWebEnv } from "@/env.js";
import { createWebRpcContext, type WebRpcDeps } from "@/rpc-context.js";
import { createWebServer } from "@/server.js";

export function main(): void {
  const env = loadWebEnv();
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
  });

  const deps: WebRpcDeps = { env, logger, database, s3, objectStorage, ollama, auth };
  const rpcHandler = new RPCHandler(appRouter);
  const authHandler = createAuthNodeHandler(auth);

  const shutdown = (): void => {
    s3.destroy();
    void closeDb(database).finally(() => {
      logger.info("database pool closed");
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  createWebServer({
    env,
    logger,
    rpcHandler: rpcHandler as import("@/server.js").NodeRpcHandler,
    authHandler,
    createRpcContext: (request) => createWebRpcContext(deps, request),
  }).listen(env.PORT, () => {
    logger.info({ port: env.PORT, rpcPrefix: "/api/rpc", authPrefix: "/api/auth" }, "listening");
  });
}

const bootstrapLogger = createLogger({ name: "web", level: "error" });

try {
  main();
} catch (err: unknown) {
  bootstrapLogger.fatal({ err }, "startup failed");
  process.exit(1);
}
