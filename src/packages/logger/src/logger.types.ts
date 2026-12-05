import type { Logger } from "pino";
import type { z } from "zod";
import type { logLevelSchema } from "./logger.env.js";

export type LogLevel = z.infer<typeof logLevelSchema>;

export type CreateLoggerOptions = {
  name: string;
  level: LogLevel;
};

export type { Logger };
