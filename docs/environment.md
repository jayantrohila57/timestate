# Environment

## Two separate places

| Location                                | Purpose                                                                                                                             |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `src/infra/compose/.env`                | **Shared infra Compose** — e.g. `POSTGRES_*`, `MINIO_*`. Copy from [`.env.example`](../src/infra/compose/.env.example).             |
| `src/infra/compose/services/<app>/.env` | **That app's container** — copy from `services/<app>/.env.example`. See [App containers](compose-apps.md).                          |
| `src/apps/<app>/.env`                   | **That app on the host** — validated by [`@timestate/packages/config`](../src/packages/config). Copy from the app's `.env.example`. |

Use `services/<app>/.env` for app container runtime when you add Compose app folders; use `src/infra/compose/.env` for shared infrastructure (`POSTGRES_*`, `MINIO_*`, etc.). Connect apps via `DATABASE_URL` in the app `.env` (e.g. `postgresql://timestate:localdev@localhost:4003/timestate` — see [Local services](local-services.md) and [Database](database.md)). For object storage, set `S3_*` (see [Object storage](object-storage.md)). For Ollama, set `OLLAMA_BASE_URL` on the host app (see [Ollama](ollama.md)).

## One env manager (`@timestate/packages/config`)

| Piece                                | Role                                                                                                            |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `loadAppEnv(schema, { rootDir })`    | Low-level: read `.env`, merge `process.env`, Zod parse                                                          |
| `defineAppEnv(schema)`               | Returns `{ schema, load }` — typed `env.KEY` after `.load()`                                                    |
| `src/apps/<app>.env.ts` under config | **One Zod object per application** (e.g. `timestateApiEnv`, `parseWebClientEnv` for `@timestate/timestate-web`) |

Apps import their bundle and call **`timestateApiEnv.load({ rootDir: appPackageRoot })`**. No `env.ts` in the app package. Add a new app → add one file under `packages/config/src/apps/`.

Integration packages (`db`, `storage`, …) may export **field** validators (e.g. `databaseUrlSchema`) for reuse inside app env files — not separate host env schemas.

List variables that affect Turbo caching in [turbo.json](../turbo.json) `globalEnv` when needed.

## Infra Compose

See [Local services](local-services.md). Compose reads `src/infra/compose/.env` via `env_file` / interpolation — plain key/value, no application code involved.

Web owns authentication UI. Browser configuration validates `VITE_WEB_ORIGIN` and `VITE_API_ORIGIN`; API `TIMESTATE_WEB_ORIGIN` controls CORS and trusted origins.

For the hosted fictional-fixture alpha, `AUTH_ALPHA_TEST_EMAIL` is an ignored server-only allowlist entry. Verified sign-in and magic links are restricted to this account. Production synthetic Gateway mode requires the allowlist. Remove it only after the public release/privacy gate.
