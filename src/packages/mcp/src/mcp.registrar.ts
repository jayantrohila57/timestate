import type { AnyRouter, Context } from "@orpc/server";

import { SmartCoercionHandlerPlugin } from "@orpc/json-schema";
import { McpRegistrar, type McpRegistrarOptions } from "@orpc/mcp";
import { ZodToJsonSchemaConverter } from "@orpc/zod";

import { getRpcInputShape } from "@timestate/packages-errors";

import { createMcpProcedureFilter } from "./mcp.filter.js";

const schemaConverter = new ZodToJsonSchemaConverter();
const converters = [
  new ZodToJsonSchemaConverter({
    override({ zodSchema, jsonSchema }) {
      const shape = getRpcInputShape(zodSchema);
      if (shape !== undefined) {
        const [converted] = schemaConverter.convert(shape, "input");
        Object.assign(jsonSchema, converted);
      }
    },
  }),
];

export type CreateTimestateMcpRegistrarOptions<TContext extends Context> = Omit<
  McpRegistrarOptions<TContext>,
  "filter" | "converters" | "plugins"
> & {
  /** Joined procedure paths allowed as MCP tools, e.g. `health/session/whoami`. */
  allowedProcedurePaths: ReadonlySet<string>;
};

/** oRPC router → MCP tools with Zod JSON Schema and an allowlist filter. */
export function createTimestateMcpRegistrar<T extends AnyRouter, TContext extends Context>(
  router: T,
  options: CreateTimestateMcpRegistrarOptions<TContext>,
): McpRegistrar<T> {
  const { allowedProcedurePaths, ...rest } = options;
  return new McpRegistrar(router, {
    converters,
    plugins: [new SmartCoercionHandlerPlugin({ converters })],
    filter: createMcpProcedureFilter(allowedProcedurePaths),
    ...rest,
  });
}
