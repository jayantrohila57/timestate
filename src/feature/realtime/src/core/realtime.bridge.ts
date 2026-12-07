import type { EventBus } from "@timestate/feature-events";
import type { RealtimeHub } from "../types/realtime.types.js";

/** Forward every bus event to the realtime hub. Returns unsubscribe. */
export function connectEventBusToRealtime<TIds extends string>(
  bus: EventBus<TIds>,
  hub: RealtimeHub,
): () => void {
  return bus.subscribeAll((event) => {
    hub.notify(event);
  });
}
