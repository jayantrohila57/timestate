import type { WorkerEnv } from "@timestate/packages/config";
import type { Logger } from "@timestate/packages/logger";

import { createServer, type Server } from "node:http";

import { isOk, type Result } from "@timestate/packages/errors";

export type WorkerServerOptions = {
  pingDatabase?: () => Promise<Result<void>>;
  pingObjectStorage?: () => Promise<Result<void>>;
  pingQueue?: () => Promise<Result<void>>;
};

export function createWorkerServer(
  env: WorkerEnv,
  logger: Logger,
  options?: WorkerServerOptions,
): Server {
  return createServer((req, res) => {
    const method = req.method ?? "GET";
    const url = req.url ?? "/";
    logger.info({ method, url }, "request");

    if (req.url === "/health") {
      void (async () => {
        const checks: Array<() => Promise<Result<void>>> = [];
        if (options?.pingDatabase) {
          checks.push(options.pingDatabase);
        }
        if (options?.pingObjectStorage) {
          checks.push(options.pingObjectStorage);
        }
        if (options?.pingQueue) {
          checks.push(options.pingQueue);
        }

        for (const run of checks) {
          const result = await run();
          if (!isOk(result)) {
            logger.warn({ problem: result.problem }, "health check failed");
            res.writeHead(503, { "content-type": "text/plain" });
            res.end("unavailable");
            return;
          }
        }

        res.writeHead(200, { "content-type": "text/plain" });
        res.end("ok");
      })();
      return;
    }
    res.writeHead(200, { "content-type": "text/plain" });
    res.end(env.WORKER_MESSAGE);
  });
}
