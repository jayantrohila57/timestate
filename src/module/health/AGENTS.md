# @timestate/module/health

Unified dependency health on `/api/rpc`: **`health.<component>.ok`** and **`health.<component>.summary`** per integration (expand with more components later).

**Import:** `@timestate/module/health` · **Filter:** `@timestate/module-health`

## Procedures (shipped)

| Procedure                | Purpose                                 |
| ------------------------ | --------------------------------------- |
| `health.db.ok`           | Postgres reachable (`context.database`) |
| `health.db.summary`      | Same check + `{ ok, component: "db" }`  |
| `health.storage.ok`      | S3/MinIO (`context.s3`)                 |
| `health.storage.summary` | Same + `component: "storage"`           |
| `health.ai.ok`           | Ollama (`context.ollama`)               |
| `health.ai.summary`      | Same + `component: "ai"`                |

Public procedures. Client input `{ query, params, body }` via `okProcedureInput` / `summaryProcedureInput`; HTTP headers on `context.headers` only. Output `{ status, message, data, error }`. **`ok`** `data` is `{ ok: true }` when up; **`summary`** adds `{ ok, component }` for dashboards.

## Layout (`src/`)

```text
db/
  db.repository.ts, db.router.ts
  ok/          → ok.schema.ts … ok.route.ts (`okRoute`, `okController`, `okService`)
  summary/     → summary.schema.ts … summary.route.ts (`summaryService` → `*.repository.ts`)
storage/, ai/  → same pattern (`storage.*` / `ai.*` at root; `ok.*` / `summary.*` in subfolders)
health.constants.ts, health.utils.ts, health.router.ts, index.ts
```

Prefix matches the folder: **`db.*` at component root**, **`ok.*` in `ok/`**, **`summary.*` in `summary/`**.

Layout (prefix = folder): [Libraries — module layout](../../../docs/libraries.md#srcmodule-layout). oRPC layers: [rpc.md](../../../docs/rpc.md#layering-per-feature). Guide: [Health](../../../docs/health.md).

When adding a **new component** here, duplicate `db/` (repository + router + `ok/` + `summary/`) and wire the folder into `health.router.ts`.

## After changes

`pnpm --filter @timestate/module-health test` · repo root `pnpm verify`
