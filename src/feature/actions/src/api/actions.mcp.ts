import type { ActionRegistry, RegisteredAction } from "../core/actions.types.js";

/** Default oRPC segments for an action mounted under its owning module router. */
export function defaultRpcPathForAction(action: RegisteredAction): readonly string[] {
  if (action.mcp?.rpcPath !== undefined) {
    return action.mcp.rpcPath;
  }
  if (action.module === action.resource) {
    return [action.module, action.operation];
  }
  return [action.module, action.resource, action.operation];
}

export function collectMcpAllowedProcedurePaths(
  registry: ActionRegistry,
  permits: (action: RegisteredAction) => boolean = () => true,
): ReadonlySet<string> {
  const paths = new Set<string>();
  for (const action of registry.list()) {
    if (action.mcp?.enabled !== true || !permits(action)) {
      continue;
    }
    paths.add(defaultRpcPathForAction(action).join("/"));
  }
  return paths;
}
