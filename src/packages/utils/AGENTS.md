# @timestate/packages/utils

**Non-business** pure helpers — one `utils.<concern>.ts` file per concern (string, duplicate-id, …). No domain logic; modules and features import these instead of copying snippets.

**Import:** `@timestate/packages/utils` · **Filter:** `@timestate/packages-utils`

## Layout (`src/`)

| File                    | Role                           |
| ----------------------- | ------------------------------ |
| `utils.duplicate-id.ts` | `findDuplicateId` for catalogs |
| `utils.string.ts`       | `splitFirstDot` and similar    |
| `index.ts`              | Re-exports only                |

Prefer **`time`**, **`files`**, **`crypto`**, or **`errors`** when a helper already belongs there.

## Guides

[Libraries — packages](../../../docs/libraries.md#srcpackages-file-names)

## After changes

`pnpm --filter @timestate/packages-utils test` · repo root `pnpm verify`
