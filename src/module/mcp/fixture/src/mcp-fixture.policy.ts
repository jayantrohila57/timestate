import { createActionRegistry } from "@timestate/feature-actions";

import { mcpFixtureActions } from "./mcp-fixture.actions.js";

export const mcpFixtureActionRegistry = createActionRegistry(mcpFixtureActions);
