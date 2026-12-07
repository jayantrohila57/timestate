# Worker app

`@timestate/timestate-worker` is the background job host in [src/apps/timestate-worker](../src/apps/timestate-worker). It loads [worker env](../src/packages/config/src/apps/timestate-worker.env.ts) (`DATABASE_URL`, `S3_*`), connects to Postgres via [`@timestate/packages/db`](database.md), starts [pg-boss](queue.md) via [`@timestate/packages/queue`](queue.md), registers queue workers from [`@timestate/feature/queue-jobs`](../src/feature/queue-jobs), optionally ensures the MinIO bucket via [`@timestate/feature/object-storage`](object-storage.md), and serves HTTP on `PORT` (default **4002**) with `GET /` and `GET /health` (DB, object storage, and queue pings). Startup and shutdown use [Pino](logger.md).

Copy [`.env.example`](../src/apps/timestate-worker/.env.example) to `.env` in the app directory for host overrides.

| Command                                                                     | Purpose                                                                            |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `pnpm --filter @timestate/timestate-worker dev`                             | `tsx` watch                                                                        |
| `pnpm --filter @timestate/timestate-worker build` then `node dist/index.js` | Compiled entry                                                                     |
| Compose profile **`worker`**                                                | [App containers](compose-apps.md) — `src/infra/compose/services/timestate-worker/` |

## First job (`timestate.probe`)

Wiring verification uses a typed probe job (payload, result, retries) defined in `@timestate/feature/queue-jobs`. The worker registers its handler on startup; producers enqueue via `enqueueProbeJob` without starting a worker. Results persist in Postgres table `queue_probe_result` ([Database](database.md)).

Run `pnpm --filter @timestate/packages-db db:migrate` before the worker or integration tests that read persisted results.
