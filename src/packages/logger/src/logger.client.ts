import type { CreateLoggerOptions, Logger } from "./logger.types.js";

import pino from "pino";

import { logCorrelation, safeTelemetryFields } from "./logger.telemetry.js";

/** Vercel classifies native console severities; keep every line as one safe JSON record. */
function vercelDestination() {
  return {
    write(line: string) {
      try {
        const { level } = JSON.parse(line) as { level?: string };
        if (level === "error" || level === "fatal") console.error(line.trimEnd());
        else if (level === "warn") console.warn(line.trimEnd());
        else if (level === "debug" || level === "trace") console.debug(line.trimEnd());
        else console.info(line.trimEnd());
      } catch {
        console.error('{"level":"error","message":"logger.output_failed"}');
      }
    },
  };
}
export function createLogger(options: CreateLoggerOptions): Logger {
  const configuration: pino.LoggerOptions = {
    name: options.name,
    level: options.level,
    base: { app: options.name },
    messageKey: "message",
    timestamp: () => `,"timestamp":"${new Date().toISOString()}"`,
    formatters: {
      level: (label) => ({ level: label }),
      log: (fields) => safeTelemetryFields(fields),
      bindings: (fields) => safeTelemetryFields(fields),
    },
    mixin: () => logCorrelation(),
  };
  return process.env["VERCEL"] === "1"
    ? pino(configuration, vercelDestination())
    : pino(configuration);
}
