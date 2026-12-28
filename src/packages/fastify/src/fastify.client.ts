import type { CreateFastifyServerOptions } from "./fastify.types.js";

import Fastify, { type FastifyInstance } from "fastify";

function pathnameFromUrl(url: string): string {
  return url.split("?")[0] ?? "/";
}

/** Baseline Fastify instance (`logger: false`); optional structured request logging via Pino. */
export function createFastifyServer(options?: CreateFastifyServerOptions): FastifyInstance {
  const server = Fastify({
    logger: false,
    ...(options?.rewriteUrl ? { rewriteUrl: options.rewriteUrl } : {}),
  });

  const logger = options?.logger;
  if (logger !== undefined) {
    server.addHook("onRequest", async (request) => {
      logger.info({ method: request.method, url: pathnameFromUrl(request.url) }, "request");
    });
  }

  return server;
}
