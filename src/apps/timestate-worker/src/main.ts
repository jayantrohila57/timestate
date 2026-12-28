import type { Server } from "node:http";

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createObjectStorageService } from "@timestate/feature/object-storage";
import { registerProbeWorker } from "@timestate/feature/queue-jobs";
import { workerEnv } from "@timestate/packages/config";
import { closeDb, createDb, pingDb } from "@timestate/packages/db";
import { createLogger } from "@timestate/packages/logger";
import { createPgBoss, pingQueue, startPgBoss, stopPgBoss } from "@timestate/packages/queue";
import { createS3Client, pingS3 } from "@timestate/packages/storage";

import { createWorkerServer } from "./server.js";

export type WorkerRuntime = {
  env: ReturnType<typeof workerEnv.load>;
  stopWork: () => Promise<void>;
  server: Server;
};

export async function startWorker(options: {
  rootDir: string;
  envInput?: Record<string, string | undefined>;
}): Promise<WorkerRuntime> {
  const env =
    options.envInput === undefined
      ? workerEnv.load({ rootDir: options.rootDir })
      : workerEnv.load({ rootDir: options.rootDir }, options.envInput);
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

  const stopWork = await registerProbeWorker(boss, { db: database.db });
  logger.info("probe worker registered");

  let shuttingDown = false;
  const shutdown = (): void => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    s3.destroy();
    void stopWork()
      .then(() => logger.info("queue workers stopped"))
      .catch((err: unknown) => logger.warn({ err }, "queue worker stop failed"));
    void stopPgBoss(boss)
      .then(() => logger.info("pg-boss stopped"))
      .catch((err: unknown) => logger.warn({ err }, "pg-boss stop failed"));
    void closeDb(database).finally(() => {
      logger.info("database pool closed");
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  const server = createWorkerServer(env, logger, {
    pingDatabase: () => pingDb(database.db),
    pingObjectStorage: () => pingS3(s3),
    pingQueue: () => pingQueue(boss),
  });

  await new Promise<void>((resolveListen, rejectListen) => {
    server.listen(env.PORT, env.HOSTNAME, () => {
      logger.info(
        { port: env.PORT, hostname: env.HOSTNAME, message: env.WORKER_MESSAGE },
        "listening",
      );
      resolveListen();
    });
    server.on("error", rejectListen);
  });

  return {
    env,
    stopWork,
    server,
  };
}

export async function main(): Promise<void> {
  const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  await startWorker({ rootDir: appRoot });
}
