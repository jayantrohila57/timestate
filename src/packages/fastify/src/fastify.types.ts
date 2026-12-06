import type { Logger } from "@timestate/packages-logger";
import type { FastifyInstance } from "fastify";

export type CreateFastifyServerOptions = {
  /** When set, logs each request as `{ method, url }` (pathname, no query). */
  logger?: Logger;
};

export type ListenFastifyOptions = {
  port: number;
  host: string;
  logger: Logger;
};

export type { FastifyInstance };
