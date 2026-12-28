import type { CreateLoggerOptions, Logger } from "./logger.types.js";

import pino from "pino";

export function createLogger(options: CreateLoggerOptions): Logger {
  return pino({
    name: options.name,
    level: options.level,
  });
}
