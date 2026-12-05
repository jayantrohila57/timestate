import { createServer, type Server } from "node:http";
import type { Env } from "@/env.js";
import { greet } from "@/lib/greet.js";

export function createWebServer(_env: Env): Server {
  return createServer((req, res) => {
    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("ok");
      return;
    }
    res.writeHead(200, { "content-type": "text/plain" });
    res.end(greet("timestate"));
  });
}
