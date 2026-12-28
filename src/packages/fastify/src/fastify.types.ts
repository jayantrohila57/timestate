import type { Logger } from "@timestate/packages-logger";
import type { FastifyInstance } from "fastify";

export type CreateFastifyServerOptions = {
  /** When set, logs each request as `{ method, url }` (pathname, no query). */
  logger?: Logger;
  /** Optional host-owned URL compatibility mapping before route matching. */
  rewriteUrl?: (request: import("node:http").IncomingMessage) => string;
};

export type ListenFastifyOptions = {
  port: number;
  host: string;
  logger: Logger;
};

export type { FastifyInstance };
