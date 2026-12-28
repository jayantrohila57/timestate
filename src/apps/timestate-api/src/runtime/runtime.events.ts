import type { ApiHostRuntime } from "@timestate/feature/api-host";
import type { AppEventsServices } from "./runtime.types.js";

import { type AppEventsRuntime, createProductionAppEventsRuntime } from "@/events/events.wiring.js";

type TimestateApiGlobal = typeof globalThis & {
  __timestateAppEvents?: AppEventsRuntime;
  __timestateAppEventsShutdownHookRegistered?: boolean;
};

import type { AppPolicyServices } from "./runtime.types.js";

export function attachAppEventsServices(
  base: ApiHostRuntime & AppPolicyServices,
): ApiHostRuntime & AppPolicyServices & AppEventsServices {
  const g = globalThis as TimestateApiGlobal;
  g.__timestateAppEvents ??= createProductionAppEventsRuntime();

  if (g.__timestateAppEventsShutdownHookRegistered !== true) {
    g.__timestateAppEventsShutdownHookRegistered = true;
    const events = g.__timestateAppEvents;
    base.addShutdownHook(() => {
      events.dispose();
    });
  }

  return {
    ...base,
    events: g.__timestateAppEvents,
  };
}
