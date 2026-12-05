import type { DomainEvent } from "@timestate/packages-events";
import type { RealtimeHub, RealtimeListener } from "./realtime.types.js";

export function createRealtimeHub(): RealtimeHub {
  const listeners = new Set<RealtimeListener>();

  return {
    notify(event: DomainEvent) {
      for (const listener of listeners) {
        listener(event);
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
