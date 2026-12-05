# oRPC API

Typed HTTP API on **Web** (`@timestate/web`), path **`/api/rpc`**, using [oRPC](https://orpc.dev/) and **Zod 4**.

## Decisions

| Topic           | Choice                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------- |
| Public API host | Web (Node HTTP now; **Next.js** + Fetch adapter later)                                    |
| Worker          | Separate **internal** oRPC later (incl. WebSocket) — not in initial scope                 |
| Endpoint        | `/api/rpc` (`RPCHandler` prefix `/api/rpc`)                                               |
| Access          | **Authenticated** app API by default; **`ping`** and **`health`** are public              |
| Context         | `env`, `logger`, `database`, `s3`, `objectStorage`, `ollama`, `user`, `requestId`         |
| Adapter         | `@orpc/server/node` now; `@orpc/server/fetch` under Next later                            |
| Shared setup    | [`@timestate/packages/rpc`](../src/packages/rpc) — builder, context types, middleware     |
| Modules         | [`@timestate/module/*`](../src/module/) — routers assembled from layered procedure files  |
| Storage (later) | Private buckets; presigned URLs and signed download via procedures — not in initial scope |

Plain **`GET /health`** on the web server remains for Compose/load balancers. RPC **`system.health`** checks Postgres and MinIO the same way as the worker. **`ai.health`** checks Ollama ([AI](ai.md)).

All AI features (streaming chat, embeddings, metadata) will be **`ai.*`** procedures on this same `/api/rpc` mount using [AI SDK + oRPC transport](ai.md) — no extra HTTP API prefixes.

## Layering (per feature)

oRPC **routes** stay thin: Zod **input** / **output** only, then delegate. No business logic in route files.

| Layer          | File suffix       | Responsibility                                                        |
| -------------- | ----------------- | --------------------------------------------------------------------- |
| **Route**      | `*.route.ts`      | `publicProcedure` / `protectedProcedure`, schemas, wire to controller |
| **Controller** | `*.controller.ts` | Map RPC context + input → service; no IO                              |
| **Service**    | `*.service.ts`    | Business rules; calls repositories                                    |
| **Repository** | `*.repository.ts` | Postgres, S3, and other external IO                                   |
| **Schema**     | `*.schema.ts`     | Zod input/output types shared by route and tests                      |

Example (`module/system`, nested subdomains):

```text
health/
  health.schema.ts
  health.repository.ts
  health.service.ts
  health.controller.ts
  health.route.ts
ping/
  ping.schema.ts
  ping.service.ts
  ping.controller.ts
  ping.route.ts
system.router.ts    → rpcBase.router({ health: healthRoute, ping: pingRoute })
```

Module layout vs flat features/packages: [Libraries](libraries.md).

## Layout

```text
src/packages/rpc/     → `rpc.procedures.ts`, `rpc.types.ts` (RpcContext)
src/module/<feature>/ → routes + controllers + services + repositories (`system`, `ai`, …)
src/apps/web/         → RPCHandler mount, context factory
```

Package agents guides: [module/system](../src/module/system/AGENTS.md) · [module/ai](../src/module/ai/AGENTS.md).

## Environment

Web uses the same data-plane variables as the worker when RPC needs DB/S3: `DATABASE_URL`, `S3_*`, and `OLLAMA_BASE_URL` for `ai.*` (see [Object storage](object-storage.md), [Ollama](ollama.md), [Environment](environment.md)).

## Auth (initial)

`user` is **`null`** until session/JWT middleware exists. **`protectedProcedure`** returns `UNAUTHORIZED` when `user` is missing. **`publicProcedure`** skips that check.

## Verification

Run [`pnpm verify`](verification.md) after router, context, or adapter changes.
