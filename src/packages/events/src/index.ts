export { createEventBus } from "./events.bus.js";
export { EVENT_ID_PATTERN } from "./events.constants.js";
export {
  DuplicateEventError,
  EventPayloadError,
  UnknownEventError,
} from "./events.errors.js";
export { createEventRegistry, defineModuleEvents } from "./events.registry.js";
export { eventDefinitionSchema, eventIdSchema } from "./events.schema.js";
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
} from "./events.types.js";
export { findDuplicateId } from "./events.utils.js";
