import { describe, expect, it } from "vitest";
import { z } from "zod";

import { createEventBus } from "./events.bus.js";
import { DuplicateEventError, EventPayloadError } from "./events.errors.js";
import { createEventRegistry, defineModuleEvents } from "./events.registry.js";

const bankEvents = defineModuleEvents("bank", [
  {
    id: "bank.created",
    name: "Bank created",
    description: "Created",
    resource: "bank",
    verb: "created",
    payload: z.object({ bankId: z.string() }),
  },
]);

describe("defineModuleEvents", () => {
  it("requires id to match resource.verb", () => {
    expect(() =>
      defineModuleEvents("bank", [
        {
          id: "bank.removed",
          name: "X",
          description: "X",
          resource: "bank",
          verb: "created",
          payload: z.object({}),
        },
      ]),
    ).toThrow();
  });
});

describe("createEventRegistry / createEventBus", () => {
  const registry = createEventRegistry(bankEvents);
  const bus = createEventBus(registry);

  it("publishes validated payloads to subscribers", () => {
    const seen: string[] = [];
    bus.subscribe("bank.created", (event) => {
      const payload = event.payload as { bankId: string };
      seen.push(payload.bankId);
    });
    bus.publish("bank.created", { bankId: "b1" }, { actionId: "create.bank" });
    expect(seen).toEqual(["b1"]);
  });

  it("rejects invalid payloads", () => {
    expect(() => bus.publish("bank.created", { bankId: 1 })).toThrow(EventPayloadError);
  });

  it("detects duplicate ids across modules", () => {
    const dup = defineModuleEvents("ledger", [
      {
        id: "bank.created",
        name: "Dup",
        description: "Dup",
        resource: "bank",
        verb: "created",
        payload: z.object({}),
      },
    ]);
    expect(() => createEventRegistry(bankEvents, dup)).toThrow(DuplicateEventError);
  });
});
