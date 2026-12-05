# Health (`module/health`)

Dependency checks live in **`@timestate/module/health`** on Web **`/api/rpc`**. Plain **`GET /health`** on web/worker stays a simple load-balancer probe — see [oRPC](rpc.md).

Responses use the standard [envelope](errors.md): `{ status, message, data, error }`. Client input is `{ query, params, body }` (health `body` is `{}`); HTTP headers live on RPC context only.

## Procedure pattern

Each integration gets a subdomain router with two public procedures:

| Suffix         | Role                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| **`.ok`**      | Ping; `success` → `data: { ok: true }`; dependency down → `failed` with `message` and `error.code`      |
| **`.summary`** | Ping; `success` → `data: { ok: boolean, component }` (always `success` status; `data.ok` is the signal) |

### Shipped

| Procedure                                      | Checks                          |
| ---------------------------------------------- | ------------------------------- |
| `health.db.ok` / `health.db.summary`           | Postgres via `packages/db`      |
| `health.storage.ok` / `health.storage.summary` | S3/MinIO via `packages/storage` |
| `health.ai.ok` / `health.ai.summary`           | Ollama via `packages/ollama`    |

Add components as new folders under `src/module/health/src/` with the same `ok` / `summary` pair. Each procedure follows **route → controller → service → repository** ([oRPC layering](rpc.md#layering-per-feature)). **File naming:** [Libraries — module layout](libraries.md#srcmodule-layout).

## Not here

- Product **AI RPC** (`chat`, `embed`, …) → future **`feature/ai`** + business modules.
- Removed **`system.*`** and **`ai.health`**.

Agents guide: [src/module/health/AGENTS.md](../src/module/health/AGENTS.md).
