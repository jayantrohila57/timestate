import type { z } from "zod";
import type { LoadAppEnvOptions } from "./config.types.js";

import { loadAppEnv } from "./config.client.js";

export type AppEnv<T extends z.ZodTypeAny> = z.infer<T>;

/** Bind a Zod schema to `loadAppEnv` — apps use `.load({ rootDir })` for typed `env.KEY`. */
export function defineAppEnv<T extends z.ZodTypeAny>(schema: T) {
  function load(
    options: LoadAppEnvOptions,
    overrides?: Record<string, string | undefined>,
  ): AppEnv<T> {
    const base = loadAppEnv(schema, options);
    if (overrides === undefined) {
      return base;
    }
    return schema.parse({ ...(base as Record<string, unknown>), ...overrides });
  }

  return { schema, load };
}
