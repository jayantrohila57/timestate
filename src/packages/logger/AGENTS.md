# @timestate/packages/logger

Pino wrapper (`createLogger`, `logLevelSchema`). Apps must not use `console.*` under `src/apps/*/src`.

**Import:** `@timestate/packages/logger` · **Filter:** `@timestate/packages-logger`

## Layout (`src/`)

| File               | Role                                        |
| ------------------ | ------------------------------------------- |
| `logger.client.ts` | `createLogger`                              |
| `logger.env.ts`    | `logLevelSchema`                            |
| `logger.types.ts`  | `LogLevel`, `CreateLoggerOptions`, `Logger` |
| `index.ts`         | Re-exports only                             |

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[Logger](../../../docs/logger.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-logger test` · repo root `pnpm verify`
