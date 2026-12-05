import { closeDb, createDb, pingDb } from "@timestate/packages/db";
import { createLogger } from "@timestate/packages/logger";
import { loadWorkerEnv } from "./env.js";
import { createWorkerServer } from "./server.js";

export function main(): void {
  const env = loadWorkerEnv();
  const logger = createLogger({ name: "worker", level: env.LOG_LEVEL });
  const database = createDb({ connectionString: env.DATABASE_URL });

  const shutdown = (): void => {
    void closeDb(database).finally(() => {
      logger.info("database pool closed");
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  createWorkerServer(env, logger, {
    pingDatabase: () => pingDb(database.db),
  }).listen(env.PORT, () => {
    logger.info({ port: env.PORT, message: env.WORKER_MESSAGE }, "listening");
  });
}
