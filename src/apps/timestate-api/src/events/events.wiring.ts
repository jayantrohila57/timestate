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
import { categoryEvents } from "@timestate/module/category";
import { fileEvents } from "@timestate/module/file";
import { folderEvents } from "@timestate/module/folder";
import { metadataEvents } from "@timestate/module/metadata";
import { roleEvents } from "@timestate/module/role";
import { sessionEvents } from "@timestate/module/session";
import { tagEvents } from "@timestate/module/tag";
import { uploadEvents } from "@timestate/module/upload";
import { userEvents } from "@timestate/module/user";

type AdminEventId =
  | (typeof userEvents.events)[number]["id"]
  | (typeof roleEvents.events)[number]["id"]
  | (typeof sessionEvents.events)[number]["id"];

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
export function createProductionAppEventsRuntime(): AppEventsRuntime<
  | AdminEventId
  | (typeof fileEvents.events)[number]["id"]
  | (typeof folderEvents.events)[number]["id"]
  | (typeof uploadEvents.events)[number]["id"]
  | (typeof metadataEvents.events)[number]["id"]
  | (typeof categoryEvents.events)[number]["id"]
  | (typeof tagEvents.events)[number]["id"]
> {
  return createAppEventsRuntime(
    userEvents,
    roleEvents,
    sessionEvents,
    fileEvents,
    folderEvents,
    uploadEvents,
    metadataEvents,
    categoryEvents,
    tagEvents,
  ) as AppEventsRuntime<
    | AdminEventId
    | (typeof fileEvents.events)[number]["id"]
    | (typeof folderEvents.events)[number]["id"]
    | (typeof uploadEvents.events)[number]["id"]
    | (typeof metadataEvents.events)[number]["id"]
    | (typeof categoryEvents.events)[number]["id"]
    | (typeof tagEvents.events)[number]["id"]
  >;
}
