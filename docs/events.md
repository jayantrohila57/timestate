# Events (domain facts)

After successful work, publish **domain events** with names like `folder.created`. These are **not** action IDs (`create.folder`). See [Actions](actions.md).

**Library:** [`@timestate/feature/events`](../src/feature/events/)

## Decisions

| Topic       | Choice                                                           |
| ----------- | ---------------------------------------------------------------- |
| Name format | `resource.verb` (past-tense verb segment, e.g. `folder.created`) |
| Definitions | Per domain **module** (`defineModuleEvents`)                     |
| Catalog     | `createEventRegistry` merges modules                             |
| Payload     | Per-event **Zod** schema                                         |
| Bus         | In-process `createEventBus` — sync handlers in v1                |
| Metadata    | Optional `actionId`, `executionId`, `actorId` on publish         |
| Persistence | None — events are messages, not an event store                   |

## Module definitions

```ts
import { z } from "zod";
import { defineModuleEvents } from "@timestate/feature/events";

export const folderEvents = defineModuleEvents("folder", [
  {
    id: "folder.created",
    name: "Folder created",
    description: "A folder was created",
    resource: "folder",
    verb: "created",
    payload: z.object({ targetId: z.string() }),
  },
]);
```

`id` must equal `` `${resource}.${verb}` ``.

## Publish after success

```ts
eventBus.publish(
  "folder.created",
  { targetId: row.id },
  { actionId: "create.folder", actorId: user.id },
);
```

Publish only **after** the mutation’s database transaction commits. If the transaction rolls back, do not publish.

## API host wiring (`timestate-api`)

| Piece        | Location                                                                  |
| ------------ | ------------------------------------------------------------------------- |
| Fixture defs | `@timestate/module/wiring-fixture` (`fixture.mutated`)                    |
| Composition  | `createAppEventsRuntime` / `createWiringFixtureEventsRuntime`             |
| Startup      | `getTimestateApiRuntime` merges the catalog, bus, hub, and bus→hub bridge |
| Shutdown     | `runtime.addShutdownHook(() => events.dispose())` drops the bridge        |

Module event catalogs merge into the same factory; the fixture catalog exercises the same types and lifecycle hooks as production wiring.

### Verification (phase 5 harness)

`runFixtureMutation` in `events.mutation.ts` writes to `app_meta`, then publishes `fixture.mutated`. Tests in `events.wiring.test.ts` assert delivery to a realtime hub subscriber, no event on rollback, and no forwarding after `dispose()`. Postgres integration tests skip when `DATABASE_URL` is unreachable (same pattern as [Queue](queue.md) integration tests).

## Build order

1. [Actions](actions.md)
2. [Permissions](permissions.md)
3. **Events** (this)
4. [Audit](audit.md)
5. [Realtime](realtime.md)

## Related

- [Audit](audit.md) — durable action log (separate from the bus)
- [Realtime](realtime.md) — forward bus events to subscribers
