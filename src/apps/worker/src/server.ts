import { createServer, type Server } from "node:http";
import type { Logger } from "@timestate/packages/logger";
import type { Env } from "./env.js";

export type WorkerServerOptions = {
  pingDatabase?: () => Promise<void>;
  pingObjectStorage?: () => Promise<void>;
  pingQueue?: () => Promise<void>;
};

export function createWorkerServer(
  env: Env,
  logger: Logger,
  options?: WorkerServerOptions,
): Server {
  return createServer((req, res) => {
    const method = req.method ?? "GET";
    const url = req.url ?? "/";
    logger.info({ method, url }, "request");

    if (req.url === "/health") {
      void (async () => {
        try {
          if (options?.pingDatabase) {
            await options.pingDatabase();
          }
          if (options?.pingObjectStorage) {
            await options.pingObjectStorage();
          }
          if (options?.pingQueue) {
            await options.pingQueue();
          }
          res.writeHead(200, { "content-type": "text/plain" });
          res.end("ok");
        } catch (err) {
          logger.warn({ err }, "health check failed");
          res.writeHead(503, { "content-type": "text/plain" });
          res.end("unavailable");
        }
      })();
      return;
    }
    res.writeHead(200, { "content-type": "text/plain" });
    res.end(env.WORKER_MESSAGE);
  });
}
