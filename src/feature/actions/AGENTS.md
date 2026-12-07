# @timestate/feature/actions

Central **action ID** registry (`verb.resource`) — definitions only; safe for frontend + backend imports. **Business catalogs** belong in each **module** (e.g. `bank.actions.ts`).

**Import:** `@timestate/feature/actions` · **Filter:** `@timestate/feature-actions`

## Layout (`src/`)

| Folder    | Role                              |
| --------- | --------------------------------- |
| `core/`   | registry, constants, types, utils |
| `api/`    | MCP path helpers (`actions.mcp*`) |
| `schema/` | Zod (`actions.schema.ts`)         |

Guide: [Actions](../../../docs/actions.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/feature-actions test` · repo root `pnpm verify`
