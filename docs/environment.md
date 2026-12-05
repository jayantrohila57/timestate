# Environment

## Two separate places

| Location                                | Purpose                                                                                                                 |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `src/infra/compose/.env`                | **Shared infra Compose** — e.g. `POSTGRES_*`, `MINIO_*`. Copy from [`.env.example`](../src/infra/compose/.env.example). |
| `src/infra/compose/services/<app>/.env` | **That app's container** — copy from `services/<app>/.env.example`. See [App containers](compose-apps.md).              |
| `src/apps/<app>/.env`                   | **That app on the host** — Zod in the app package. Copy from the app's `.env.example`.                                  |

Use `services/<app>/.env` for app container runtime; use `src/infra/compose/.env` for shared infrastructure (`POSTGRES_*`, `MINIO_*`, etc.). Connect apps via `DATABASE_URL` in the app `.env` (e.g. `postgresql://timestate:localdev@localhost:4003/timestate` — see [Local services](local-services.md) and [Database](database.md)). For object storage, set `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and `S3_BUCKET` (see [Object storage](object-storage.md)). For Ollama, set `OLLAMA_BASE_URL` on Web (see [Ollama](ollama.md)).

## Apps (Zod + `@timestate/packages/config`)

1. Define a schema in the app, e.g. [src/apps/web/src/env.ts](../src/apps/web/src/env.ts).
2. Call [`loadAppEnv()`](../src/packages/config/src/config.client.ts) from `@timestate/packages/config` with the app package root so it reads `src/apps/<app>/.env`.
3. Add `zod` to the app; keep shared parsing logic in `@timestate/packages/config`, not shared variable names.

List variables that affect Turbo caching in [turbo.json](../turbo.json) `globalEnv` when needed.

## Infra Compose

See [Local services](local-services.md). Compose reads `src/infra/compose/.env` via `env_file` / interpolation — plain key/value, no application code involved.
