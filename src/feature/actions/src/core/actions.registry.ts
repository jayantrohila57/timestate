import type {
  ActionDefinition,
  ActionDefinitionInput,
  ActionModuleDefinition,
  ActionRegistry,
  RegisteredAction,
} from "./actions.types.js";

import { actionDefinitionSchema } from "../schema/actions.schema.js";
import { findDuplicateId } from "./actions.utils.js";

export class DuplicateActionError extends Error {
  readonly duplicateId: string;
  readonly modules: readonly string[];

  constructor(duplicateId: string, modules: readonly string[]) {
    super(`Duplicate action id "${duplicateId}" in modules: ${modules.join(", ")}`);
    this.name = "DuplicateActionError";
    this.duplicateId = duplicateId;
    this.modules = modules;
  }
}

export class UnknownActionError extends Error {
  readonly actionId: string;

  constructor(actionId: string) {
    super(`Unknown action id: ${actionId}`);
    this.name = "UnknownActionError";
    this.actionId = actionId;
  }
}

function validateUniqueInModule(module: string, actions: readonly ActionDefinition[]): void {
  const duplicate = findDuplicateId(actions.map((action) => action.id));
  if (duplicate !== undefined) {
    throw new DuplicateActionError(duplicate, [module]);
  }
}

/**
 * Validate and freeze a module's action list. Safe for client + server imports.
 */
export function defineModuleActions<
  const TModule extends string,
  const TActions extends readonly ActionDefinitionInput[],
>(
  module: TModule,
  actions: TActions,
): ActionModuleDefinition<TModule, { [K in keyof TActions]: ActionDefinition }> {
  const parsed = actions.map((action) => actionDefinitionSchema.parse(action));
  validateUniqueInModule(module, parsed);
  return { module, actions: parsed as { [K in keyof TActions]: ActionDefinition } };
}

/**
 * Aggregate module action catalogs. Throws {@link DuplicateActionError} on id collisions.
 */
export function createActionRegistry<const TModules extends readonly ActionModuleDefinition[]>(
  ...modules: TModules
): ActionRegistry<TModules[number]["actions"][number]["id"]> {
  const byId = new Map<string, RegisteredAction>();
  const ownerById = new Map<string, string>();

  for (const { module, actions } of modules) {
    for (const action of actions) {
      const existingModule = ownerById.get(action.id);
      if (existingModule !== undefined) {
        throw new DuplicateActionError(action.id, [existingModule, module]);
      }
      ownerById.set(action.id, module);
      byId.set(action.id, { ...action, module });
    }
  }

  const frozenIds = [...byId.keys()] as TModules[number]["actions"][number]["id"][];

  return {
    modules: modules.map((item) => item.module),
    get(id) {
      return byId.get(id);
    },
    has(id): id is TModules[number]["actions"][number]["id"] {
      return byId.has(id);
    },
    require(id) {
      const action = byId.get(id);
      if (action === undefined) {
        throw new UnknownActionError(id);
      }
      return action;
    },
    list() {
      return [...byId.values()];
    },
    ids() {
      return frozenIds;
    },
  };
}
