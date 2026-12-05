# Environment

## Two separate places

| Location                 | Purpose                                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/infra/compose/.env` | **Docker Compose only** — variables for containers (e.g. `POSTGRES_*`). No Zod, no Node. Copy from [`.env.example`](../src/infra/compose/.env.example). |
| `src/apps/<app>/.env`    | **That app only** — validated with Zod in the app package. Copy from the app's `.env.example`.                                                          |

Do not put app secrets in the compose `.env` unless a container needs them. Do not point Compose at an app `.env`.

## Apps (Zod + `@timestate/config`)

1. Define a schema in the app, e.g. [src/apps/web/src/env.ts](../src/apps/web/src/env.ts).
2. Call [`loadAppEnv()`](../src/packages/config/src/load-app-env.ts) from `@timestate/config` with the app package root so it reads `src/apps/<app>/.env`.
3. Add `zod` to the app; keep shared parsing logic in `@timestate/config`, not shared variable names.

List variables that affect Turbo caching in [turbo.json](../turbo.json) `globalEnv` when needed.

## Infra Compose

See [Local services](local-services.md). Compose reads `src/infra/compose/.env` via `env_file` / interpolation — plain key/value, no application code involved.
