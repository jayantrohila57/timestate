# Health (`module/health`)

Dependency checks live in **`@timestate/module/health`** on Web **`/api/rpc`**. Plain **`GET /health`** on web/worker stays a simple load-balancer probe — see [oRPC](rpc.md).

## Procedure pattern

Each integration gets a subdomain router with two public procedures:

| Suffix         | Role                                                     |
| -------------- | -------------------------------------------------------- |
| **`.ok`**      | Ping the dependency; output `{ ok: true }` or RPC error  |
| **`.summary`** | Same ping; output `{ ok: boolean, component: "<name>" }` |

### Shipped

| Procedure                                      | Checks                          |
| ---------------------------------------------- | ------------------------------- |
| `health.db.ok` / `health.db.summary`           | Postgres via `packages/db`      |
| `health.storage.ok` / `health.storage.summary` | S3/MinIO via `packages/storage` |
| `health.ai.ok` / `health.ai.summary`           | Ollama via `packages/ollama`    |

Add components (queue, worker reachability, …) as new folders under `src/module/health/src/` with the same `ok` / `summary` pair. **File naming:** [Libraries — module layout](libraries.md#srcmodule-layout) (`db.*` at component root; `ok.*` / `summary.*` inside those subfolders). Copy an existing component (`db/`, `storage/`, `ai/`).

## Not here

- Product **AI RPC** (`chat`, `embed`, …) → future **`feature/ai`** + business modules, not `health.ai` (that name is the Ollama backend only).
- Removed **`system.*`** and **`ai.health`** — superseded by this module.

Agents guide: [src/module/health/AGENTS.md](../src/module/health/AGENTS.md). Run [verification](verification.md) after changing procedures or RPC context deps.
