import type { CreateLoggerOptions, Logger } from "./logger.types.js";

import pino from "pino";

export function createLogger(options: CreateLoggerOptions): Logger {
  return pino({
    name: options.name,
    level: options.level,
    base: null,
    redact: {
      paths: [
        "err",
        "error",
        "req.headers",
        "res.headers",
        "headers",
        "body",
        "password",
        "token",
        "authorization",
        "cookie",
      ],
      remove: true,
    },
  });
}
