import type { DomainEvent, EventBus, EventHandler, EventRegistry } from "../types/events.types.js";

import { EventPayloadError } from "./events.errors.js";

async function invokeHandler(handler: EventHandler, event: DomainEvent): Promise<void> {
  await handler(event);
}

export function createEventBus<TIds extends string>(registry: EventRegistry<TIds>): EventBus<TIds> {
  const byId = new Map<string, Set<EventHandler>>();
  const globalHandlers = new Set<EventHandler>();

  function listenersFor(id: string): Set<EventHandler> {
    let set = byId.get(id);
    if (set === undefined) {
      set = new Set();
      byId.set(id, set);
    }
    return set;
  }

  function dispatch(event: DomainEvent): void {
    const handlers = listenersFor(event.id);
    for (const handler of handlers) {
      void invokeHandler(handler, event).catch(() => undefined);
    }
    for (const handler of globalHandlers) {
      void invokeHandler(handler, event).catch(() => undefined);
    }
  }

  return {
    registry,
    publish(id, payload, meta = {}) {
      const definition = registry.require(id);
      const parsed = definition.payload.safeParse(payload);
      if (!parsed.success) {
        throw new EventPayloadError(id, parsed.error.issues);
      }
      const event: DomainEvent<typeof id, typeof parsed.data> = {
        id,
        payload: parsed.data,
        meta: {
          ...meta,
          occurredAt: meta.occurredAt ?? new Date(),
        },
      };
      dispatch(event);
      return event;
    },
    subscribe(id, handler) {
      const handlers = listenersFor(id);
      handlers.add(handler);
      return () => {
        handlers.delete(handler);
      };
    },
    subscribeAll(handler) {
      globalHandlers.add(handler);
      return () => {
        globalHandlers.delete(handler);
      };
    },
  };
}
