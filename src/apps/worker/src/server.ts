import { createServer, type Server } from "node:http";
import type { Logger } from "@timestate/packages/logger";
import type { Env } from "./env.js";

export function createWorkerServer(env: Env, logger: Logger): Server {
  return createServer((req, res) => {
    const method = req.method ?? "GET";
    const url = req.url ?? "/";
    logger.info({ method, url }, "request");

    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("ok");
      return;
    }
    res.writeHead(200, { "content-type": "text/plain" });
    res.end(env.WORKER_MESSAGE);
  });
}
