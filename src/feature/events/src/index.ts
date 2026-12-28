export type {
  DomainEvent,
  EventBus,
  EventDefinition,
  EventDefinitionInput,
  EventHandler,
  EventId,
  EventMeta,
  EventModuleDefinition,
  EventRegistry,
  RegisteredEvent,
} from "./types/events.types.js";

export { findDuplicateId } from "@timestate/packages-utils";

export { createEventBus } from "./core/events.bus.js";
export { EVENT_ID_PATTERN } from "./core/events.constants.js";
export {
  DuplicateEventError,
  EventPayloadError,
  UnknownEventError,
} from "./core/events.errors.js";
export { createEventRegistry, defineModuleEvents } from "./core/events.registry.js";
export { eventDefinitionSchema, eventIdSchema } from "./schema/events.schema.js";
