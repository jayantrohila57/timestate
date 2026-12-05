import {
  createEventBus,
  createEventRegistry,
  defineModuleEvents,
} from "@timestate/packages-events";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { connectEventBusToRealtime } from "./realtime.bridge.js";
import { createRealtimeHub } from "./realtime.hub.js";

const events = defineModuleEvents("bank", [
  {
    id: "bank.created",
    name: "Bank created",
    description: "Created",
    resource: "bank",
    verb: "created",
    payload: z.object({ bankId: z.string() }),
  },
]);

describe("connectEventBusToRealtime", () => {
  it("forwards published events to hub subscribers", () => {
    const registry = createEventRegistry(events);
    const bus = createEventBus(registry);
    const hub = createRealtimeHub();
    connectEventBusToRealtime(bus, hub);

    const ids: string[] = [];
    hub.subscribe((event) => {
      ids.push(event.id);
    });

    bus.publish("bank.created", { bankId: "b1" });
    expect(ids).toEqual(["bank.created"]);
  });
});
