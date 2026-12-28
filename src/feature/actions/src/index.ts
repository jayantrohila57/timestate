export type { McpActionExposure } from "./api/actions.mcp.schema.js";
export type {
  ActionDefinition,
  ActionDefinitionInput,
  ActionId,
  ActionModuleDefinition,
  ActionRegistry,
  RegisteredAction,
} from "./core/actions.types.js";

export {
  collectMcpAllowedProcedurePaths,
  defaultRpcPathForAction,
} from "./api/actions.mcp.js";
export { mcpActionExposureSchema } from "./api/actions.mcp.schema.js";
export { ACTION_ID_PATTERN } from "./core/actions.constants.js";
export {
  createActionRegistry,
  DuplicateActionError,
  defineModuleActions,
  UnknownActionError,
} from "./core/actions.registry.js";
export { findDuplicateId, parseActionId } from "./core/actions.utils.js";
export { actionDefinitionSchema, actionIdSchema } from "./schema/actions.schema.js";
