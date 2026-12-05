# Logging

Apps use [**Pino**](https://getpino.io/) via workspace package [`@timestate/packages/logger`](../src/packages/logger). Do not use `console.*` in application code under `src/apps/*/src`.

## Usage

```typescript
import { createLogger } from "@timestate/packages/logger";

const logger = createLogger({ name: "web", level: env.LOG_LEVEL });
logger.info({ port: env.PORT }, "listening");
```

`LOG_LEVEL` comes from each app’s Zod env (`debug` | `info` | `warn` | `error`). Pino writes structured JSON to stdout (default for Docker and local `pnpm dev`).

## Apps

- **Startup** — create one logger in `main` with `env.LOG_LEVEL`; log listen URL, dependency readiness, and shutdown.
- **HTTP** — pass that logger into the app server; log each request as `logger.info({ method, url }, "request")` (see web and worker `server.ts`).
- **Entrypoint** — if `main` can throw before env is loaded, use a small bootstrap logger (`name` + `level: "error"`) and `logger.fatal({ err }, "startup failed")`; do not use `console.*` under `src/apps/*/src`.

## Package

- Source: [src/packages/logger](../src/packages/logger)
- Export: `createLogger`, `logLevelSchema`, `LogLevel`

Add `"@timestate/packages": "workspace:*"` if missing, export the library from [src/packages/package.json](../src/packages/package.json), and import `@timestate/packages/logger`. Run `pnpm install` after changing workspace dependencies.
