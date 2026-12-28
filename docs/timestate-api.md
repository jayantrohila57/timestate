# Timestate API (`@timestate/timestate-api`)

Public HTTP host in [src/apps/timestate-api](../src/apps/timestate-api): [**Fastify**](https://fastify.dev/) + [**oRPC**](https://orpc.dev/) at **`/api/rpc`** (`@orpc/server/fastify`). Domain procedures live in [module](../src/module) and [feature](../src/feature); the app assembles `appRouter` and builds `TimestateRpcContext`. The router includes [Better Auth session procedures](auth.md#email-and-password-through-orpc).

## App layout

| Path                     | Role                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------- |
| `src/main.ts`            | `getTimestateApiRuntime` → `startServer`                                            |
| `src/actions/`           | App action catalog + role policy (`createActionRegistry`, `defineRole`)             |
| `src/runtime/`           | Policy + events attachment; `getTimestateApiRuntime` singleton                      |
| `src/events/`            | Fixture event catalog, bus/hub composition ([Events](events.md))                    |
| `src/rpc/rpc.router.ts`  | `createAppRouter` (`auth`, `health`, private document and management domain routes) |
| `src/rpc/rpc.context.ts` | Merge policy services into `TimestateRpcContext` per request                        |
| `src/server/`            | `createServer` (Fastify + oRPC mount), `startServer` (listen)                       |
| `src/wiring/`            | Phase-local fixture routers and Postgres integration tests only                     |

Base env/DB/auth wiring: [`@timestate/feature/api-host`](../src/feature/api-host) (`createApiHostRuntime`). The app merges module action catalogs in `src/actions/actions.catalog.ts` via `createActionRegistry` ([Actions](actions.md), [Permissions](permissions.md), [Audit](audit.md)). At startup, `attachAppPolicyServices` builds `createDrizzleAuditStore` + `createAuditRecorder` against `DATABASE_URL`. Handlers read `context.actionRegistry`, `context.permissionPolicy`, and `context.auditRecorder` ([oRPC](rpc.md)).

Production appRouter composes independent infrastructure domain routes and injects actionRegistry, permissionPolicy, auditRecorder and eventBus into RPC/REST/MCP contexts. **`src/wiring/*`** stays harness-only (phase 1 invoke fixture).

**MCP:** `createServer` registers **`/api/mcp`** with `collectMcpAllowedProcedurePaths(appActionRegistry)` and role-/scope-restricted discovery. The 62 eligible procedures use cookie-authenticated or local OAuth access. See [MCP](mcp.md).

Local/Compose: set **`TIMESTATE_WEB_ORIGIN`** (default `http://localhost:4000`) **`TIMESTATE_CONSOLE_ORIGIN`** (default `http://localhost:4007`), and **`TIMESTATE_AUTH_ORIGIN`** (default `http://localhost:4008`) on the API for CORS and Better Auth `trustedOrigins` — see [Auth](auth.md#browser-spa-cross-origin) and [`timestate-api/.env.example`](../src/apps/timestate-api/.env.example).

Fastify baseline + listen: [`@timestate/packages/fastify`](../src/packages/fastify). oRPC on Fastify: `registerRpcOnFastify` in [`@timestate/packages/rpc`](../src/packages/rpc).

No bespoke application routes in the app — use **`health.*`** and independent module routers on `/api/rpc` ([Health](health.md), [oRPC](rpc.md)). Optional plain **`GET /api/health`** for load balancers can be added on the host later without duplicating domain logic.

Copy [`.env.example`](../src/apps/timestate-api/.env.example) to `.env`.

- `pnpm --filter @timestate/timestate-api dev`
- `pnpm --filter @timestate/timestate-api build` · `start`

## REST and OpenAPI

- **`/api/rest`** serves the oRPC procedures that explicitly declare a REST route. The REST transport shares request authentication, validation and response envelopes with RPC.
- **`GET /api/rest/docs`** serves the interactive Scalar reference.
- **`GET /api/rest/openapi.json`** serves the generated OpenAPI document for import into other tools.

REST credential requests send plain JSON, such as `{"email":"user@example.com","password":"your-password"}` to `POST /api/rest/auth/sign-in`. The same-origin browser session cookie is used by `GET /api/rest/auth/session`, `POST /api/rest/auth/sign-out`, and subsequent RPC calls. The docs are public and load the Scalar UI script from its CDN.

To expose another procedure, add explicit REST metadata with `restRoute`. Give each route a summary, describe its inputs and outcomes, and include named response examples in the operation metadata. In Scalar, open an operation and switch between its HTTP status tabs under **Responses**. REST account creation returns `201`, sign-in rejection returns `401`, validation returns `400`, rate limits return `429`, and unavailable dependencies return `503` on check routes. Summary routes return `200` with `data.ok: false` when a dependency is down. An unmatched REST method or path returns `404` with `error.code: NOT_FOUND`. RPC keeps its existing HTTP and envelope behavior. The mounted routes and generated spec use the same opt-in filter.

## Library namespace

Folder lists include `childItemCount` for every returned item: the number of active **immediate** child folders and files owned by the requesting account. It is zero for an empty folder, excludes deleted records and excludes grandchildren. The count is computed only for the page of listed folders with two grouped owner-scoped queries; no per-item query or persisted counter. Single-folder reads and mutation records may omit the count; clients refresh folder-list queries after folder/file/upload mutations.

Library is the infrastructure-facing name for files, folders, uploads, file metadata, categories and tags. Each resource retains its domain module, service, registry and permissions.

- Canonical REST: `/api/rest/library/{files,folders,uploads,categories,tags}`, including existing file metadata/category/tag subresources. Domain metrics are `/api/rest/library/stats/{files,folders,uploads,metadata,categories,tags}`.
- Canonical RPC: `library.fileList`, `library.folderCreate` and the remaining domain-owned operations; metrics `library.stats.files` etc.
- Older REST resource paths and RPC `privateFiles.*` / Library-related `stats.*` requests are rewritten internally to canonical URLs without redirects or duplicate OpenAPI entries. Other stats remain in `stats.*`.
- Stable action IDs, permission keys, schemas, data, and MCP tool names are unchanged. MCP uses a compatibility composition of the same procedure instances. New typed callers use canonical paths.

## Docker Compose (profile `api`)

Service **`timestate-api`** in [`src/infra/compose/services/timestate-api`](../src/infra/compose/services/timestate-api/) — image from monorepo root (`pnpm deploy` in Dockerfile). Host **`:4001`**. Connects to **`timestate-postgres`**, **`timestate-minio`**, and **`timestate-ollama`** on the Compose network (start Ollama with `--profile ollama` for `health.ai.*`).

```bash
pnpm --filter @timestate/packages-db db:migrate   # DATABASE_URL with localhost:4003

docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose --profile api up -d --build timestate-api

./src/infra/scripts/compose-verify-timestate-api.sh
```

Set `BETTER_AUTH_SECRET` in the shell or the Compose project’s `.env` before starting the API. Optional overrides: [`services/timestate-api/.env.example`](../src/infra/compose/services/timestate-api/.env.example). Set **`BETTER_AUTH_URL`** to the URL clients use (default `http://localhost:4001`).

## Related

- [Apps](apps.md) · [Verification](verification.md) · [Auth](auth.md) · [MCP](mcp.md)
