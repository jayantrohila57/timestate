# @timestate/feature/events

Domain **event catalog** (`resource.verb`) and in-process **event bus**.

**Import:** `@timestate/feature/events` · **Filter:** `@timestate/feature-events`

## Layout (`src/`)

| Folder    | Role                             |
| --------- | -------------------------------- |
| `core/`   | bus, registry, errors, constants |
| `schema/` | Zod                              |
| `types/`  | shared types                     |

Guide: [Events](../../../docs/events.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/feature-events test` · repo root `pnpm verify`
