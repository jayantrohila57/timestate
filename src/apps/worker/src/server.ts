import { createServer, type Server } from "node:http";
import type { Env } from "./env.js";

export function createWorkerServer(env: Env): Server {
  return createServer((req, res) => {
    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("ok");
      return;
    }
    res.writeHead(200, { "content-type": "text/plain" });
    res.end(env.WORKER_MESSAGE);
  });
}
