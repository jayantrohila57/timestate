# Queue (pg-boss)

Job queue integration lives in [`@timestate/packages/queue`](../src/packages/queue). Apps depend on `"@timestate/packages": "workspace:*"` and import `@timestate/packages/queue`.

pg-boss uses the same Postgres database as Drizzle ([Database](database.md)). Reuse `DATABASE_URL` unless you intentionally isolate queues on another database.

## Package layout

| Path            | Role                                                       |
| --------------- | ---------------------------------------------------------- |
| `src/env.ts`    | `queueConnectionSchema` (alias of `databaseUrlSchema`)     |
| `src/client.ts` | `createPgBoss`, `startPgBoss`, `stopPgBoss`                |
| `src/health.ts` | `pingQueue(boss)` → `boss.isInstalled()` (schema migrated) |

`createPgBoss` accepts a connection string or `{ connectionString, boss? }` where `boss` is passed to the pg-boss constructor (for example `schema`).

Call `await startPgBoss(boss)` on startup; pg-boss applies its schema migrations automatically. Call `await stopPgBoss(boss)` on shutdown.

The package re-exports `PgBoss` and common types from `pg-boss` so apps do not need a direct dependency.

## Typical usage (worker or web)

```ts
import { createPgBoss, startPgBoss, stopPgBoss, type PgBoss } from "@timestate/packages/queue";

const boss = createPgBoss(process.env.DATABASE_URL!);
await startPgBoss(boss);

await boss.createQueue("example");
await boss.send("example", { hello: "world" });

await boss.work("example", async ([job]) => {
  // handle job.data
});

// shutdown hook
await stopPgBoss(boss);
```

## Verification

- **Unit tests** — `pnpm --filter @timestate/packages-queue test`
- **Postgres integration** — the same command runs `queue.integration.test.ts` when Postgres is reachable (default URL `postgresql://timestate:localdev@localhost:4003/timestate`, or set `QUEUE_INTEGRATION_URL` / `DATABASE_URL`). The suite skips automatically if the database is down (CI without Postgres).
- **Worker** — with local Postgres and MinIO, `pnpm --filter @timestate/worker dev` then `curl -s -o /dev/null -w '%{http_code}' http://localhost:4002/health` should return `200` once pg-boss has migrated.

Run [verification](verification.md) after changing the queue package or wiring it in an app.
