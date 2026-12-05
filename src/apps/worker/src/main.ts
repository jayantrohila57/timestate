import { createObjectStorageService } from "@timestate/feature/object-storage";
import { closeDb, createDb, pingDb } from "@timestate/packages/db";
import { createLogger } from "@timestate/packages/logger";
import { createPgBoss, pingQueue, startPgBoss, stopPgBoss } from "@timestate/packages/queue";
import { createS3Client, pingS3 } from "@timestate/packages/storage";
import { loadWorkerEnv } from "./env.js";
import { createWorkerServer } from "./server.js";

export async function main(): Promise<void> {
  const env = loadWorkerEnv();
  const logger = createLogger({ name: "worker", level: env.LOG_LEVEL });
  const database = createDb({ connectionString: env.DATABASE_URL });
  const boss = createPgBoss(env.DATABASE_URL);
  const s3 = createS3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: true,
  });
  const objectStorage = createObjectStorageService({ client: s3, bucket: env.S3_BUCKET });

  void objectStorage.ensureBucket().then(
    () => logger.info({ bucket: env.S3_BUCKET }, "object storage bucket ready"),
    (err: unknown) =>
      logger.warn({ err, bucket: env.S3_BUCKET }, "object storage bucket ensure failed"),
  );

  await startPgBoss(boss);
  logger.info("pg-boss queue ready");

  const shutdown = (): void => {
    s3.destroy();
    void stopPgBoss(boss)
      .then(() => logger.info("pg-boss stopped"))
      .catch((err: unknown) => logger.warn({ err }, "pg-boss stop failed"));
    void closeDb(database).finally(() => {
      logger.info("database pool closed");
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  createWorkerServer(env, logger, {
    pingDatabase: () => pingDb(database.db),
    pingObjectStorage: () => pingS3(s3),
    pingQueue: () => pingQueue(boss),
  }).listen(env.PORT, () => {
    logger.info({ port: env.PORT, message: env.WORKER_MESSAGE }, "listening");
  });
}
