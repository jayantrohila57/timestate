# Database (Drizzle)

Postgres access lives in [`@timestate/packages/db`](../src/packages/db). Apps depend on `"@timestate/packages": "workspace:*"` and import `@timestate/packages/db`.

## Local Postgres

Connection URL (Compose on host port **4003**):

```text
postgresql://timestate:localdev@localhost:4003/timestate
```

Set `DATABASE_URL` in the app `.env` when you wire queries (see [Environment](environment.md)). The db package scripts read `DATABASE_URL` from the environment (copy [`.env.example`](../src/packages/db/.env.example) for CLI use).

## Package layout

| Path                 | Role                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| `src/db.*.schema.ts` | One file per table group — see [AGENTS.md](../src/packages/db/AGENTS.md); barrel `db.schema.ts` re-exports all |
| `src/db.client.ts`   | `createDb`, `closeDb`                                                                                          |
| `src/db.types.ts`    | `Db`, `Database`, and related types                                                                            |
| `src/db.env.ts`      | `databaseUrlSchema` (Zod) for `DATABASE_URL`                                                                   |
| `src/db.health.ts`   | `pingDb(db)` → `SELECT 1`                                                                                      |
| `drizzle/`           | SQL migrations (`drizzle-kit generate`)                                                                        |
| `drizzle.config.ts`  | Drizzle Kit config (postgres dialect)                                                                          |

## Scripts (from repo root)

```bash
export DATABASE_URL=postgresql://timestate:localdev@localhost:4003/timestate

pnpm --filter @timestate/packages-db db:generate   # after schema changes
pnpm --filter @timestate/packages-db db:migrate    # apply migrations
pnpm --filter @timestate/packages-db db:studio     # optional UI
```

A **host app** validates `DATABASE_URL`, calls `createDb` on startup, and can expose `pingDb` on a health route (503 if Postgres is down) — see [Apps](apps.md).

Run [verification](verification.md) after schema or client changes. Add new tables in a dedicated `db.<domain>.schema.ts` (or extend `db.auth.schema.ts` for auth tables), list the file in `drizzle.config.ts`, generate a migration, and apply it against local Postgres before relying on them in apps.
