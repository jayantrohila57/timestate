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

## First job (`timestate.probe`)

Typed probe jobs for wiring verification live in [`@timestate/feature/queue-jobs`](../src/feature/queue-jobs):

| Piece                                            | Role                                           |
| ------------------------------------------------ | ---------------------------------------------- |
| `probeJobPayloadSchema` / `probeJobResultSchema` | Zod payload and persisted result               |
| `enqueueProbeJob(boss, payload)`                 | Independent producer (API, tests, scripts)     |
| `registerProbeWorker(boss, { db })`              | Worker-side queue + handler registration       |
| `queue_probe_result`                             | Drizzle table for idempotent persisted results |

Queue name: **`timestate.probe`**. Default retry: `retryLimit` 5, `retryDelay` 1s (see `probeQueueOptions` in the feature). Handlers treat `failUntilAttempt` on the payload as a transient failure until `job.retryCount` reaches that value. Re-delivery with an existing `runId` row does not insert a duplicate result.

The API host registers this handler once before listening; its queue consumer stops before the shared database pool is closed. The standalone worker app is retired. Domain code in later phases should add new job modules beside `probe` in `feature/queue-jobs` or future domain features.

## Typical usage (API-hosted jobs and producers)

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
- **Probe job** — `pnpm --filter @timestate/feature-queue-jobs test` runs `queue-jobs.probe.integration.test.ts` when Postgres is up and migrations include `queue_probe_result`.
- **API host lifecycle** — `pnpm --filter @timestate/timestate-api test`

Run [verification](verification.md) after changing the queue package or wiring it in an app.
