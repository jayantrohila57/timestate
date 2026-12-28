import type {
  EventDefinition,
  EventDefinitionInput,
  EventModuleDefinition,
  EventRegistry,
  RegisteredEvent,
} from "../types/events.types.js";

import { findDuplicateId } from "@timestate/packages-utils";

import { eventDefinitionSchema } from "../schema/events.schema.js";
import { DuplicateEventError, UnknownEventError } from "./events.errors.js";

function validateUniqueInModule(module: string, events: readonly EventDefinition[]): void {
  const duplicate = findDuplicateId(events.map((event) => event.id));
  if (duplicate !== undefined) {
    throw new DuplicateEventError(duplicate, [module]);
  }
}

/**
 * Validate and freeze a module's event list.
 */
export function defineModuleEvents<
  const TModule extends string,
  const TEvents extends readonly EventDefinitionInput[],
>(
  module: TModule,
  events: TEvents,
): EventModuleDefinition<TModule, { [K in keyof TEvents]: EventDefinition }> {
  const parsed = events.map((event) => eventDefinitionSchema.parse(event));
  validateUniqueInModule(module, parsed);
  return { module, events: parsed as { [K in keyof TEvents]: EventDefinition } };
}

/**
 * Aggregate module event catalogs. Throws {@link DuplicateEventError} on id collisions.
 */
export function createEventRegistry<const TModules extends readonly EventModuleDefinition[]>(
  ...modules: TModules
): EventRegistry<TModules[number]["events"][number]["id"]> {
  const byId = new Map<string, RegisteredEvent>();
  const ownerById = new Map<string, string>();

  for (const { module, events } of modules) {
    for (const event of events) {
      const existingModule = ownerById.get(event.id);
      if (existingModule !== undefined) {
        throw new DuplicateEventError(event.id, [existingModule, module]);
      }
      ownerById.set(event.id, module);
      byId.set(event.id, { ...event, module });
    }
  }

  const frozenIds = [...byId.keys()] as TModules[number]["events"][number]["id"][];

  return {
    modules: modules.map((item) => item.module),
    get(id) {
      return byId.get(id);
    },
    has(id): id is TModules[number]["events"][number]["id"] {
      return byId.has(id);
    },
    require(id) {
      const event = byId.get(id);
      if (event === undefined) {
        throw new UnknownEventError(id);
      }
      return event;
    },
    list() {
      return [...byId.values()];
    },
    ids() {
      return frozenIds;
    },
  };
}
