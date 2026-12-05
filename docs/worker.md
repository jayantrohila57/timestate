# Worker app

`@timestate/worker` is a minimal Node.js worker in [src/apps/worker](../src/apps/worker). Its [entry point](../src/apps/worker/src/index.ts) loads [app env](../src/apps/worker/src/env.ts) (`DATABASE_URL`, `S3_*`), connects to Postgres via [`@timestate/packages/db`](database.md), starts [pg-boss](queue.md) via [`@timestate/packages/queue`](queue.md), ensures the MinIO bucket via [`@timestate/feature/object-storage`](object-storage.md), starts an HTTP server on `PORT` (`GET /`, `GET /health` with DB, object-storage, and queue pings), logs startup (including `WORKER_MESSAGE`, default `hello world`), and logs each request with [Pino](logger.md).

Copy [`.env.example`](../src/apps/worker/.env.example) to `.env` in the app directory for local overrides.

- `pnpm --filter @timestate/worker dev` — run with `tsx` in watch mode.
- `pnpm --filter @timestate/worker build` then `node src/apps/worker/dist/index.js` — run the compiled entry point.
- [Docker](compose-apps.md) — `src/infra/compose/services/worker/`.
