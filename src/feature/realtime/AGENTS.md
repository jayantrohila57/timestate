# @timestate/feature/realtime

In-process realtime fan-out from domain events (`RealtimeHub`, event bridge).

**Import:** `@timestate/feature/realtime` · **Filter:** `@timestate/feature-realtime`

## Layout (`src/`)

| Folder   | Role           |
| -------- | -------------- |
| `core/`  | hub, bridge    |
| `types/` | listener types |

Guide: [Realtime](../../../docs/realtime.md)

## After changes

`pnpm --filter @timestate/feature-realtime test` · repo root `pnpm verify`
