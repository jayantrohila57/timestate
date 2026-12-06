/** Procedure path as oRPC router segments, e.g. `["health","session","whoami"]`. */
export type McpProcedurePath = readonly string[];

export function formatMcpProcedurePath(path: McpProcedurePath): string {
  return path.join("/");
}
