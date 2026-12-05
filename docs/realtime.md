# Realtime (in-process notifications)

Forward [domain events](events.md) to **subscribers** inside the server process. WebSocket or SSE adapters can attach to the hub later without duplicating the event catalog.

**Library:** [`@timestate/packages/realtime`](../src/packages/realtime/)

## Decisions

| Topic       | Choice                                                 |
| ----------- | ------------------------------------------------------ |
| Source      | [Event bus](events.md) via `connectEventBusToRealtime` |
| Hub         | `createRealtimeHub` — sync fan-out to listeners        |
| Transport   | In-process only in v1; not a second envelope           |
| Persistence | None                                                   |

## Wire bus → hub

```ts
import { connectEventBusToRealtime, createRealtimeHub } from "@timestate/packages/realtime";

const hub = createRealtimeHub();
const disconnect = connectEventBusToRealtime(eventBus, hub);

hub.subscribe((event) => {
  // later: push to WebSocket clients
});
```

## Related

- [Events](events.md) — publish domain facts
- [Errors](errors.md) — streaming contracts stay separate from RPC envelopes
