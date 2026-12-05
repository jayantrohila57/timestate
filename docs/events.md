# Events (domain facts)

After successful work, publish **domain events** with names like `bank.created`. These are **not** action IDs (`create.bank`). See [Actions](actions.md).

**Library:** [`@timestate/packages/events`](../src/packages/events/)

## Decisions

| Topic       | Choice                                                         |
| ----------- | -------------------------------------------------------------- |
| Name format | `resource.verb` (past-tense verb segment, e.g. `bank.created`) |
| Definitions | Per business **module** (`defineModuleEvents`)                 |
| Catalog     | `createEventRegistry` merges modules                           |
| Payload     | Per-event **Zod** schema                                       |
| Bus         | In-process `createEventBus` — sync handlers in v1              |
| Metadata    | Optional `actionId`, `executionId`, `actorId` on publish       |
| Persistence | None — events are messages, not an event store                 |

## Module definitions

```ts
import { z } from "zod";
import { defineModuleEvents } from "@timestate/packages/events";

export const bankEvents = defineModuleEvents("bank", [
  {
    id: "bank.created",
    name: "Bank created",
    description: "A bank record was created",
    resource: "bank",
    verb: "created",
    payload: z.object({ bankId: z.string() }),
  },
]);
```

`id` must equal `` `${resource}.${verb}` ``.

## Publish after success

```ts
eventBus.publish("bank.created", { bankId: row.id }, { actionId: "create.bank", actorId: user.id });
```

## Build order

1. [Actions](actions.md)
2. [Permissions](permissions.md)
3. **Events** (this)
4. [Audit](audit.md)
5. [Realtime](realtime.md)

## Related

- [Audit](audit.md) — durable action log (separate from the bus)
- [Realtime](realtime.md) — forward bus events to subscribers
