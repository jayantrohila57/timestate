# @timestate/feature/queue-jobs

pg-boss **probe job** helpers for wiring/health checks (not product domains).

**Import:** `@timestate/feature/queue-jobs` · **Filter:** `@timestate/feature-queue-jobs`

## Layout (`src/`)

| Folder   | Role                                          |
| -------- | --------------------------------------------- |
| `probe/` | producer, worker, handler, schema, repository |

Guide: [Queue](../../../docs/queue.md)

## After changes

`pnpm --filter @timestate/feature-queue-jobs test` · repo root `pnpm verify`
