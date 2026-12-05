import { createLogger } from "@timestate/packages/logger";
import { loadWorkerEnv } from "./env.js";
import { createWorkerServer } from "./server.js";

export function main(): void {
  const env = loadWorkerEnv();
  const logger = createLogger({ name: "worker", level: env.LOG_LEVEL });
  createWorkerServer(env, logger).listen(env.PORT, () => {
    logger.info({ port: env.PORT, message: env.WORKER_MESSAGE }, "listening");
  });
}
