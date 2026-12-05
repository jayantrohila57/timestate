# Logging

Apps use [**Pino**](https://getpino.io/) via workspace package [`@timestate/packages/logger`](../src/packages/logger). Do not use `console.*` in application code under `src/apps/*/src`.

## Usage

```typescript
import { createLogger } from "@timestate/packages/logger";

const logger = createLogger({ name: "web", level: env.LOG_LEVEL });
logger.info({ port: env.PORT }, "listening");
```

`LOG_LEVEL` comes from each app’s Zod env (`debug` | `info` | `warn` | `error`). Pino writes structured JSON to stdout (default for Docker and local `pnpm dev`).

## Package

- Source: [src/packages/logger](../src/packages/logger)
- Export: `createLogger`, `logLevelSchema`, `LogLevel`

Add `"@timestate/packages": "workspace:*"` if missing, export the library from [src/packages/package.json](../src/packages/package.json), and import `@timestate/packages/logger`. Run `pnpm install` after changing workspace dependencies.
