# @timestate/packages/queue

pg-boss on Postgres (`createPgBoss`, `startPgBoss`, `stopPgBoss`, `pingQueue`). Uses same URL rules as `packages/db`.

**Import:** `@timestate/packages/queue` · **Filter:** `@timestate/packages-queue`

## Layout (`src/`)

| File                        | Role                             |
| --------------------------- | -------------------------------- |
| `queue.client.ts`           | pg-boss lifecycle                |
| `queue.env.ts`              | connection Zod                   |
| `queue.types.ts`            | `PgBoss`, options types          |
| `queue.health.ts`           | `pingQueue`                      |
| `queue.integration.test.ts` | Skips if Postgres down (`:4003`) |
| `index.ts`                  | Re-exports only                  |

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[Queue](../../../docs/queue.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-queue test` · repo root `pnpm verify`
