import pino from "pino";
import type { CreateLoggerOptions, Logger } from "./logger.types.js";

export function createLogger(options: CreateLoggerOptions): Logger {
  return pino({
    name: options.name,
    level: options.level,
  });
}
