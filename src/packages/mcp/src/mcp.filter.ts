import type { McpProcedurePath } from "./mcp.types.js";

import { formatMcpProcedurePath } from "./mcp.types.js";

export function createMcpProcedureFilter(allowedPaths: ReadonlySet<string>) {
  return (_procedure: unknown, path: string[]): boolean =>
    allowedPaths.has(formatMcpProcedurePath(path));
}

export function mcpPathSetFromList(paths: readonly McpProcedurePath[]): ReadonlySet<string> {
  return new Set(paths.map((p) => formatMcpProcedurePath(p)));
}
