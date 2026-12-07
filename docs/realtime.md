# Realtime (in-process notifications)

Forward [domain events](events.md) to **subscribers** inside the server process. WebSocket or SSE adapters can attach to the hub later without duplicating the event catalog.

**Library:** [`@timestate/feature/realtime`](../src/feature/realtime/)

## Decisions

| Topic       | Choice                                                 |
| ----------- | ------------------------------------------------------ |
| Source      | [Event bus](events.md) via `connectEventBusToRealtime` |
| Hub         | `createRealtimeHub` — sync fan-out to listeners        |
| Transport   | In-process only in v1; not a second envelope           |
| Persistence | None                                                   |

## Wire bus → hub

```ts
import { connectEventBusToRealtime, createRealtimeHub } from "@timestate/feature/realtime";

const hub = createRealtimeHub();
const disconnect = connectEventBusToRealtime(eventBus, hub);

hub.subscribe((event) => {
  // later: push to WebSocket clients
});
```

Call `disconnect()` (or `AppEventsRuntime.dispose()` in `timestate-api`) on shutdown so the bus stops fanning out to the hub.

## Browser transport (scope)

| Topic                | Phase 5 decision                                                                 |
| -------------------- | -------------------------------------------------------------------------------- |
| WebSocket / SSE      | **Out of scope** — hub stays in-process; no HTTP streaming mount in the API yet  |
| Auth on streams      | Deferred until a transport is added (reuse RPC session cookies / Better Auth)    |
| Subscriber isolation | Covered in-process via separate `hub.subscribe` listeners; browser isolation TBD |

When product needs live UI updates, add a thin adapter that maps `RealtimeHub` notifications to an authenticated SSE or WebSocket route without duplicating the [event catalog](events.md). That work is not part of phase 5 fixture wiring.

## API host

`timestate-api` composes `createRealtimeHub` with `connectEventBusToRealtime` at startup. See [Events — API host wiring](events.md#api-host-wiring-timestate-api).

## Related

- [Events](events.md) — publish domain facts
- [Errors](errors.md) — streaming contracts stay separate from RPC envelopes
