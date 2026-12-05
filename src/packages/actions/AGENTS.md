# @timestate/packages/actions

Central **action ID** registry (`verb.resource`) — definitions only; safe for frontend + backend imports.

**Import:** `@timestate/packages/actions` · **Filter:** `@timestate/packages-actions`

## Layout (`src/`)

| File                   | Role                                            |
| ---------------------- | ----------------------------------------------- |
| `actions.schema.ts`    | Zod: `actionIdSchema`, `actionDefinitionSchema` |
| `actions.types.ts`     | `ActionDefinition`, `ActionRegistry`, …         |
| `actions.registry.ts`  | `defineModuleActions`, `createActionRegistry`   |
| `actions.utils.ts`     | `findDuplicateId`, `parseActionId`              |
| `actions.constants.ts` | `ACTION_ID_PATTERN`                             |
| `index.ts`             | Re-exports only                                 |

Business modules export `defineModuleActions(...)`; apps call `createActionRegistry(...)` once.

Guide: [Actions](../../../docs/actions.md)

## After changes

`pnpm --filter @timestate/packages-actions test` · repo root `pnpm verify`
