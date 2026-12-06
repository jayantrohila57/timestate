# Timestate API (`@timestate/timestate-api`)

Public HTTP host in [src/apps/timestate-api](../src/apps/timestate-api): [**Fastify**](https://fastify.dev/) + [**oRPC**](https://orpc.dev/) at **`/api/rpc`** (`@orpc/server/fastify`). Domain procedures live in [module](../src/module) and [feature](../src/feature); the app assembles `appRouter` and builds `TimestateRpcContext`. The router includes [Better Auth session procedures](auth.md#email-and-password-through-orpc).

## App layout

| Path                    | Role                                                          |
| ----------------------- | ------------------------------------------------------------- |
| `src/main.ts`           | `getApiHostRuntime` → `startServer`                           |
| `src/rpc/rpc.router.ts` | `createAppRouter` (`auth`, `health` from feature/module)      |
| `src/server/`           | `createServer` (Fastify + oRPC mount), `startServer` (listen) |

Runtime wiring and per-request RPC context: [`@timestate/feature/api-host`](../src/feature/api-host). Fastify baseline + listen: [`@timestate/packages/fastify`](../src/packages/fastify). oRPC on Fastify: `registerRpcOnFastify` in [`@timestate/packages/rpc`](../src/packages/rpc).

No bespoke product routes in the app — use **`health.*`** and future module routers on `/api/rpc` ([Health](health.md), [oRPC](rpc.md)). Optional plain **`GET /api/health`** for load balancers can be added on the host later without duplicating domain logic.

Copy [`.env.example`](../src/apps/timestate-api/.env.example) to `.env`.

- `pnpm --filter @timestate/timestate-api dev`
- `pnpm --filter @timestate/timestate-api build` · `start`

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

- [Apps](apps.md) · [Verification](verification.md) · [Auth](auth.md) · [MCP](mcp.md) (future mount)
