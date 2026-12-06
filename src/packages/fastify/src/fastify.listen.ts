import type { FastifyInstance } from "fastify";
import type { ListenFastifyOptions } from "./fastify.types.js";

/** Bind and log when listening. Rejects if the port is unavailable. */
export async function listenFastify(
  server: FastifyInstance,
  options: ListenFastifyOptions,
): Promise<void> {
  const { port, host, logger } = options;
  await server.listen({ port, host });
  logger.info({ port, host }, "listening");
}
