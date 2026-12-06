import { createActionRegistry, defineModuleActions } from "@timestate/feature/actions";

/** Platform actions (MCP-exposed RPC smoke until product modules register their own). */
const platformHealthActions = defineModuleActions("health", [
  {
    id: "whoami.session",
    name: "Session whoami",
    description: "Report whether the caller is authenticated (RPC session smoke)",
    resource: "session",
    operation: "whoami",
    audit: false,
    mcp: { enabled: true, name: "session_whoami", readOnly: true },
  },
]);

export const appActionRegistry = createActionRegistry(platformHealthActions);
