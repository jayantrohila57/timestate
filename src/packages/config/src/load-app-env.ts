import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { z } from "zod";

export type LoadAppEnvOptions = {
  /** App package root (directory that contains `.env`). */
  rootDir: string;
  /** Defaults to `.env` under `rootDir`. */
  envFile?: string;
};

function parseDotEnvFile(path: string): Record<string, string> {
  if (!existsSync(path)) {
    return {};
  }

  const values: Record<string, string> = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const separator = trimmed.indexOf("=");
    if (separator === -1) {
      continue;
    }
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

/** Load an app-local `.env` file, merge with `process.env`, validate with Zod. */
export function loadAppEnv<T extends z.ZodTypeAny>(
  schema: T,
  options: LoadAppEnvOptions,
): z.infer<T> {
  const envPath = resolve(options.rootDir, options.envFile ?? ".env");
  const fromFile = parseDotEnvFile(envPath);
  return schema.parse({ ...fromFile, ...process.env });
}
