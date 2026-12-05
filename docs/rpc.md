# oRPC API

Typed HTTP API on **Web** (`@timestate/web`), path **`/api/rpc`**, using [oRPC](https://orpc.dev/) and **Zod 4**.

## Decisions

| Topic           | Choice                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------- |
| Public API host | Web (Node HTTP now; **Next.js** + Fetch adapter later)                                    |
| Worker          | Separate **internal** oRPC later (incl. WebSocket) — not in initial scope                 |
| Endpoint        | `/api/rpc` (`RPCHandler` prefix `/api/rpc`)                                               |
| Access          | **Authenticated** app API by default; **`health.*`** checks are public                    |
| Context         | `env`, `logger`, `database`, `s3`, `objectStorage`, `ollama`, `user`, `requestId`         |
| Adapter         | `@orpc/server/node` now; `@orpc/server/fetch` under Next later                            |
| Shared setup    | [`@timestate/packages/rpc`](../src/packages/rpc) — builder, context types, middleware     |
| Modules         | [`@timestate/module/*`](../src/module/) — routers assembled from layered procedure files  |
| Storage (later) | Private buckets; presigned URLs and signed download via procedures — not in initial scope |

Plain **`GET /health`** on the web server remains for Compose/load balancers. RPC dependency checks use **`health.<component>.ok`** and **`health.<component>.summary`** ([Health](health.md)).

Product AI procedures (`chat`, `embed`, …) will mount on `/api/rpc` later via **`feature/ai`** and business modules — see [AI](ai.md).

## Layering (per feature)

oRPC **routes** stay thin: Zod **input** / **output** only, then delegate. No business logic in route files.

| Layer          | File suffix       | Responsibility                                                        |
| -------------- | ----------------- | --------------------------------------------------------------------- |
| **Route**      | `*.route.ts`      | `publicProcedure` / `protectedProcedure`, schemas, wire to controller |
| **Controller** | `*.controller.ts` | Map RPC context + input → service; no IO                              |
| **Service**    | `*.service.ts`    | Business rules; calls repositories                                    |
| **Repository** | `*.repository.ts` | Postgres, S3, and other external IO                                   |
| **Schema**     | `*.schema.ts`     | Zod input/output types shared by route and tests                      |

Example (`module/health`, component `db`):

```text
db/
  db.repository.ts
  ok/
    ok.schema.ts … ok.route.ts
  summary/
    summary.schema.ts … summary.route.ts
  db.router.ts    → rpcBase.router({ ok: okRoute, summary: summaryRoute })
health.router.ts  → rpcBase.router({ db, storage, ai, … })
```

**Prefix = current folder:** `db.*` at the component root; `ok.*` inside `ok/`; `summary.*` inside `summary/`.

Module layout vs flat features/packages: [Libraries](libraries.md).

## Layout

```text
src/packages/rpc/     → `rpc.procedures.ts`, `rpc.types.ts` (RpcContext)
src/module/*          → business / platform routers (`health`, future `user`, …)
src/apps/web/         → RPCHandler mount, context factory
```

Module agents guide: [module/health](../src/module/health/AGENTS.md).

## Environment

Web uses the same data-plane variables as the worker when RPC needs DB/S3: `DATABASE_URL`, `S3_*`, and `OLLAMA_BASE_URL` for `health.ai.*` (see [Object storage](object-storage.md), [Ollama](ollama.md), [Environment](environment.md)).

## Auth (initial)

`user` is **`null`** until session/JWT middleware exists. **`protectedProcedure`** returns `UNAUTHORIZED` when `user` is missing. **`publicProcedure`** skips that check.

## Verification

Run [`pnpm verify`](verification.md) after router, context, or adapter changes.
