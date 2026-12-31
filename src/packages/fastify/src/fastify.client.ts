import type { CreateFastifyServerOptions } from "./fastify.types.js";

import { randomUUID } from "node:crypto";

import Fastify, { type FastifyInstance } from "fastify";

import { currentOperationContext, withOperationContext } from "@timestate/packages-logger";

/** A generated request ID, never a caller-provided header or raw pathname. */
export function createFastifyServer(options?: CreateFastifyServerOptions): FastifyInstance {
  const server = Fastify({
    logger: false,
    requestIdHeader: false,
    genReqId: () => currentOperationContext()?.requestId ?? randomUUID(),
    ...(options?.rewriteUrl ? { rewriteUrl: options.rewriteUrl } : {}),
  });
  const logger = options?.logger;
  server.addHook("onRequest", (request, reply, done) => {
    reply.header("x-request-id", request.id);
    withOperationContext({ requestId: request.id }, done);
  });
  if (logger) {
    server.addHook("onResponse", async (request, reply) => {
      const fields = {
        requestId: request.id,
        module: "http",
        method: request.method,
        statusCode: reply.statusCode,
        durationMs: reply.elapsedTime,
      };
      if (reply.statusCode >= 500) logger.error(fields, "http.response_error");
      else if (reply.statusCode >= 400) logger.warn(fields, "http.response_rejected");
      else logger.debug(fields, "http.response");
    });
  }
  return server;
}
