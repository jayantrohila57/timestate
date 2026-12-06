# oRPC API

Typed HTTP API on **Web** (`@timestate/web`), path **`/api/rpc`**, using [oRPC](https://orpc.dev/) and **Zod 4**.

## Decisions

| Topic           | Choice                                                                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Public API host | Web (**Next.js** Route Handlers + Fetch adapter)                                                                                        |
| Worker          | Separate **internal** oRPC later (incl. WebSocket) — not in initial scope                                                               |
| Endpoint        | `/api/rpc` (`RPCHandler` prefix `/api/rpc`)                                                                                             |
| Access          | **Authenticated** app API by default; **`health.*`** checks are public                                                                  |
| Request shape   | Client `{ query, params, body }` via `rpcProcedureInput` + `.input(clientSchema)`; HTTP `headers` on context only ([Errors](errors.md)) |
| Response shape  | Fixed `{ status, message, data, error }` on every procedure — no thrown oRPC errors for control flow                                    |
| Context         | `env`, `logger`, `database`, `s3`, `objectStorage`, `ollama`, `user`, `requestId`, `headers` (from HTTP)                                |
| Streaming / WS  | Separate typed contracts — not the request–response envelope ([Errors](errors.md))                                                      |
| Adapter         | `@orpc/server/fetch` — handler in `src/core/rpc/handler.ts`, Route Handler re-exports in `src/app/api/rpc`                              |
| Browser client  | `getRpcClient()` — `@orpc/client/fetch` `RPCLink` → `/api/rpc`                                                                          |
| Server client   | `getServerRpcClient()` — `createRouterClient` + per-request `TimestateRpcContext` (RSC / Server Actions)                                |
| Shared setup    | [`@timestate/packages/rpc`](../src/packages/rpc) — builder, context types, middleware                                                   |
| Modules         | [`@timestate/module/*`](../src/module/) — routers assembled from layered procedure files                                                |
| Storage (later) | Private buckets; presigned URLs and signed download via procedures — not in initial scope                                               |

Plain **`GET /api/health`** on web ( **`GET /health`** on worker) remains for Compose/load balancers. RPC dependency checks use **`health.<component>.ok`** and **`health.<component>.summary`** ([Health](health.md)).

Product AI procedures (`chat`, `embed`, …) will mount on `/api/rpc` later via **`feature/ai`** and business modules — see [AI](ai.md).

A subset of procedures can be exposed as [MCP](mcp.md) tools at `/api/mcp` when enabled on the [action registry](actions.md).

## Layering (per feature)

oRPC **routes** stay thin: Zod **input** / **output** only, then delegate. No business logic in route files.

| Layer          | File suffix       | Responsibility                                                                                                |
| -------------- | ----------------- | ------------------------------------------------------------------------------------------------------------- |
| **Route**      | `*.route.ts`      | `rpcProcedureInput` + `.input` / `timestateResponseSchema` + `runEnvelope` → controller ([Errors](errors.md)) |
| **Controller** | `*.controller.ts` | Map RPC context + input → service; no IO                                                                      |
| **Service**    | `*.service.ts`    | Business rules; calls repositories; return `Result` or output unions — no `throw` ([Errors](errors.md))       |
| **Repository** | `*.repository.ts` | Postgres, S3, and other external IO                                                                           |
| **Schema**     | `*.schema.ts`     | Zod input/output types shared by route and tests                                                              |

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
src/apps/web/src/core/rpc/
  router.ts           → `appRouter`, `AppRouter`
  rpc-context.ts      → `createRpcContext`, `createRpcContextFromHeaders`
  handler.ts          → `RPCHandler`, `handleRpcRequest`, `RPC_PREFIX`
  client.ts           → `getRpcClient` (browser)
  server.ts           → `getServerRpcClient` (RSC)
src/app/api/rpc/      → thin `route.ts` re-exports (`runtime: nodejs`)
```

Module agents guide: [module/health](../src/module/health/AGENTS.md).

## Environment

Web uses the same data-plane variables as the worker when RPC needs DB/S3: `DATABASE_URL`, `S3_*`, and `OLLAMA_BASE_URL` for `health.ai.*` (see [Object storage](object-storage.md), [Ollama](ollama.md), [Environment](environment.md)).

## Auth

**Context:** Web (and later Next) builds `TimestateRpcContext` with `resolveRpcUser(auth, headers)` — `user` is `{ id, roles }` or `null` (anonymous).

| Procedure                                       | Use                                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------- |
| `publicProcedure`                               | Anyone (`health.*`, …)                                                          |
| `authenticatedProcedure` / `protectedProcedure` | Requires `context.user`; otherwise returns envelope `UNAUTHORIZED` (no `throw`) |

Per-action checks: `policy.can(context.user, permission)` + `forbiddenResponse()` for `FORBIDDEN`.

## Verification

Run [`pnpm verify`](verification.md) after router, context, or adapter changes.
