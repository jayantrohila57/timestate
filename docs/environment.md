# Environment

## Two separate places

| Location                                | Purpose                                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/infra/compose/.env`                | **Shared infra Compose** — e.g. `POSTGRES_*`. Copy from [`.env.example`](../src/infra/compose/.env.example). |
| `src/infra/compose/services/<app>/.env` | **That app's container** — copy from `services/<app>/.env.example`. See [App containers](compose-apps.md).   |
| `src/apps/<app>/.env`                   | **That app on the host** — Zod in the app package. Copy from the app's `.env.example`.                       |

Use `services/<app>/.env` for container runtime; use the root compose `.env` only for shared infrastructure.

## Apps (Zod + `@timestate/config`)

1. Define a schema in the app, e.g. [src/apps/web/src/env.ts](../src/apps/web/src/env.ts).
2. Call [`loadAppEnv()`](../src/packages/config/src/load-app-env.ts) from `@timestate/config` with the app package root so it reads `src/apps/<app>/.env`.
3. Add `zod` to the app; keep shared parsing logic in `@timestate/config`, not shared variable names.

List variables that affect Turbo caching in [turbo.json](../turbo.json) `globalEnv` when needed.

## Infra Compose

See [Local services](local-services.md). Compose reads `src/infra/compose/.env` via `env_file` / interpolation — plain key/value, no application code involved.
