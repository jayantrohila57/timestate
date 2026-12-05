# Logging

Apps use [**Pino**](https://getpino.io/) via workspace package [`@timestate/logger`](../src/packages/logger). Do not use `console.*` in application code under `src/apps/*/src`.

## Usage

```typescript
import { createLogger } from "@timestate/logger";

const logger = createLogger({ name: "web", level: env.LOG_LEVEL });
logger.info({ port: env.PORT }, "listening");
```

`LOG_LEVEL` comes from each app’s Zod env (`debug` | `info` | `warn` | `error`). Pino writes structured JSON to stdout (default for Docker and local `pnpm dev`).

## Package

- Source: [src/packages/logger](../src/packages/logger)
- Export: `createLogger`, `logLevelSchema`, `LogLevel`

Add `@timestate/logger` as a dependency on any app or library that logs. Run `pnpm install` after adding the workspace dependency.
