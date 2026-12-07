import {
  createEventBus,
  createEventRegistry,
  type EventBus,
  type EventModuleDefinition,
  type EventRegistry,
} from "@timestate/feature/events";
import {
  connectEventBusToRealtime,
  createRealtimeHub,
  type RealtimeHub,
} from "@timestate/feature/realtime";
import { bankEvents } from "@timestate/module/bank";
import { wiringFixtureEvents } from "@timestate/module/wiring-fixture";

export type AppEventsRuntime<TIds extends string = string> = {
  registry: EventRegistry<TIds>;
  eventBus: EventBus<TIds>;
  realtimeHub: RealtimeHub;
  dispose(): void;
};

export function createAppEventsRuntime<const TModules extends readonly EventModuleDefinition[]>(
  ...modules: TModules
): AppEventsRuntime<TModules[number]["events"][number]["id"]> {
  const registry = createEventRegistry(...modules);
  const eventBus = createEventBus(registry);
  const realtimeHub = createRealtimeHub();
  const disconnectBus = connectEventBusToRealtime(eventBus, realtimeHub);

  return {
    registry,
    eventBus,
    realtimeHub,
    dispose() {
      disconnectBus();
    },
  };
}

/** Default event stack for timestate-api wiring verification (fixture catalog only). */
export function createWiringFixtureEventsRuntime(): AppEventsRuntime<"fixture.mutated"> {
  return createAppEventsRuntime(wiringFixtureEvents) as AppEventsRuntime<"fixture.mutated">;
}

/** Production event stack (domain modules on `appRouter`). */
export function createProductionAppEventsRuntime(): AppEventsRuntime<"bank.created"> {
  return createAppEventsRuntime(bankEvents) as AppEventsRuntime<"bank.created">;
}
