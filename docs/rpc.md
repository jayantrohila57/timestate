# oRPC API

Typed HTTP API using [oRPC](https://orpc.dev/) and **Zod 4**. Modules live in [`@timestate/module/*`](../src/module/); [`@timestate/timestate-api`](../src/apps/timestate-api) mounts `appRouter` at **`/api/rpc`**.

## Decisions

| Topic           | Choice                                                                                                                                                                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public API host | `@timestate/timestate-api` — Fastify + `@orpc/server/fastify` at `/api/rpc` ([Timestate API](timestate-api.md))                                                                                                                                                                       |
| Worker          | Separate **internal** oRPC later (incl. WebSocket) — not in initial scope                                                                                                                                                                                                             |
| Endpoint        | `/api/rpc` (`RPCHandler` prefix `/api/rpc`)                                                                                                                                                                                                                                           |
| Access          | **Authenticated** app API by default; **`health.*`** checks are public                                                                                                                                                                                                                |
| Request shape   | Client `{ query, params, body }` via `rpcProcedureInput` + `.input(clientSchema)`; HTTP `headers` on context only ([Errors](errors.md))                                                                                                                                               |
| Response shape  | Fixed `{ status, message, data, error }` on every procedure — no thrown oRPC errors for control flow                                                                                                                                                                                  |
| Context         | `env`, `logger`, `database`, `s3`, `objectStorage`, `ollama`, `user`, `requestId`, `headers` (from HTTP), optional `resHeaders` (adapter), `clientIp` (host), plus `actionRegistry`, `permissionPolicy`, `auditRecorder`, `eventBus` (wired by `@timestate/timestate-api` at startup) |
| Streaming / WS  | Separate typed contracts — not the request–response envelope ([Errors](errors.md))                                                                                                                                                                                                    |
| Shared setup    | [`@timestate/packages/rpc`](../src/packages/rpc) — builder, context types, middleware                                                                                                                                                                                                 |
| Modules         | [`@timestate/module/*`](../src/module/) — routers assembled from layered procedure files                                                                                                                                                                                              |
| Storage (later) | Private buckets; presigned URLs and signed download via procedures — not in initial scope                                                                                                                                                                                             |

Load-balancer **`GET /api/health`** (or similar) is defined on the host app. RPC dependency checks use **`health.<component>.ok`** and **`health.<component>.summary`** ([Health](health.md)).

Product AI procedures (`chat`, `embed`, …) will mount via **`feature/ai`** and business modules — see [AI](ai.md).

Library owns the canonical `library.*` RPC namespace and `/library/*` REST paths (including `library.stats.*`). Resource-specific modules still own their own procedures and permissions. Legacy HTTP routes are internally rewritten, while MCP compatibility preserves existing tool names. See [API Library namespace](timestate-api.md#library-namespace).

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
src/packages/rpc/       → procedures, `TimestateRpcContext`, `registerRpcOnFastify`
src/feature/api-host/   → `getApiHostRuntime`, `createRpcContext` (auth + wired deps)
src/module/*            → business / platform routers (`health`, future `user`, …)
src/apps/timestate-api/ → `rpc.router.ts`, thin `server/*` ([Timestate API](timestate-api.md))
```

Module agents guide: [module/health](../src/module/health/AGENTS.md).

## Environment

The host app validates `DATABASE_URL`, `S3_*`, and `OLLAMA_BASE_URL` for `health.ai.*` when RPC needs those backends ([Object storage](object-storage.md), [Ollama](ollama.md), [Environment](environment.md)).

## Auth

Build `TimestateRpcContext` with `resolveRpcUser(auth, headers)` — `user` is `{ id, roles }` or `null` (anonymous).

| Procedure                                       | Use                                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------- |
| `publicProcedure`                               | Anyone (`health.*`, …)                                                          |
| `authenticatedProcedure` / `protectedProcedure` | Requires `context.user`; otherwise returns envelope `UNAUTHORIZED` (no `throw`) |

Per-action checks: `policy.can(context.user, permission)` + `forbiddenResponse()` for `FORBIDDEN`.

## Verification

Run [`pnpm verify`](verification.md) after router, context, or adapter changes.

Browser JSON oRPC calls through the shared Query Kit transport resolve after at least 500ms by default, measured from actual network start. Slow responses are not delayed further; cancellation interrupts the remaining wait. Per-client `minimumDurationMs` can override this presentation minimum. REST/MCP/server handling, SSE and genuine upload progress are unaffected.
