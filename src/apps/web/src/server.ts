import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { Logger } from "@timestate/packages/logger";
import type { TimestateRpcContext } from "@timestate/packages/rpc";
import type { Env } from "@/env.js";
import { greet } from "@/lib/greet.js";

export const RPC_PREFIX = "/api/rpc" as const;

export type NodeRpcHandler = {
  handle: (
    request: IncomingMessage,
    response: ServerResponse,
    options: { prefix: typeof RPC_PREFIX; context: TimestateRpcContext },
  ) => Promise<{ matched: boolean }>;
};

export type WebServerOptions = {
  env: Env;
  logger: Logger;
  rpcHandler: NodeRpcHandler;
  createRpcContext: (request: IncomingMessage) => TimestateRpcContext;
};

export function createWebServer(options: WebServerOptions): Server {
  const { rpcHandler, createRpcContext, logger } = options;

  return createServer((req, res) => {
    const method = req.method ?? "GET";
    const url = req.url?.split("?")[0] ?? "/";
    logger.info({ method, url }, "request");
    void handleRequest(req, res, rpcHandler, createRpcContext);
  });
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  rpcHandler: NodeRpcHandler,
  createRpcContext: (request: IncomingMessage) => TimestateRpcContext,
): Promise<void> {
  const url = req.url?.split("?")[0] ?? "/";

  if (url === RPC_PREFIX || url.startsWith(`${RPC_PREFIX}/`)) {
    const { matched } = await rpcHandler.handle(req, res, {
      prefix: RPC_PREFIX,
      context: createRpcContext(req),
    });
    if (matched) {
      return;
    }
  }

  if (url === "/health") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }

  res.writeHead(200, { "content-type": "text/plain" });
  res.end(greet("timestate"));
}
