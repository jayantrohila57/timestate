import type { Logger } from "pino";
import pino from "pino";
import type { LogLevel } from "./levels.js";

export type CreateLoggerOptions = {
  name: string;
  level: LogLevel;
};

export type { Logger };

export function createLogger(options: CreateLoggerOptions): Logger {
  return pino({
    name: options.name,
    level: options.level,
  });
}
