# @timestate/packages/db

Postgres via Drizzle + `pg` (`createDb`, `pingDb`, `schema`). Domain tables belong here; oRPC lives in `module/*`.

**Import:** `@timestate/packages/db` · **Filter:** `@timestate/packages-db`

## Layout (`src/`)

| File                    | Role                                    |
| ----------------------- | --------------------------------------- |
| `db.client.ts`          | `createDb`, `closeDb`                   |
| `db.<domain>.schema.ts` | One Drizzle file per table group        |
| `db.schema.ts`          | Barrel re-export (imports + public API) |
| `db.types.ts`           | `Database`, `Db`, `DatabaseUrl`, …      |
| `db.env.ts`             | `databaseUrlSchema`                     |
| `db.health.ts`          | `pingDb`                                |
| `index.ts`              | Re-exports only                         |

`drizzle.config.ts` lists every `src/db.*.schema.ts`. Migrations under `drizzle/`.

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[Database](../../../docs/database.md) · [Libraries](../../../docs/libraries.md)

## After changes

Schema change → `db:generate` / `db:migrate` (see [database.md](../../../docs/database.md)). Then `pnpm --filter @timestate/packages-db test` · `pnpm verify`.
