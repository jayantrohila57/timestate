# MCP (Model Context Protocol)

Expose selected oRPC procedures as **MCP tools** (conventionally at **`/api/mcp`**), using [`@orpc/mcp`](https://orpc.dev/docs/integrations/mcp) and [`@modelcontextprotocol/server`](https://modelcontextprotocol.io). Business logic stays in [modules](libraries.md) and [oRPC](rpc.md) handlers.

## Decisions

| Topic     | Choice                                                                                                           |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| Router    | Same `appRouter` as `/api/rpc`                                                                                   |
| Exposure  | Opt-in per [action](actions.md): `mcp: { enabled: true, … }`                                                     |
| Allowlist | `collectMcpAllowedProcedurePaths(appActionRegistry)`                                                             |
| Package   | `@timestate/packages/mcp` — registrar + path filter (no feature imports)                                         |
| Transport | `createMcpHandler` (stateless streamable HTTP) via `registerMcpOnFastify`                                        |
| Auth      | Forwards HTTP cookies/headers into `TimestateRpcContext` (Better Auth)                                           |
| Host app  | `createServer` mounts `/api/mcp` on `@timestate/timestate-api` (phase 8 fixture host remains for isolated tests) |

## Enable a tool

1. In the module’s `*.actions.ts`, set `mcp.enabled: true` (optional `readOnly`, `rpcPath`). The **client-visible tool id** follows the oRPC procedure path (e.g. `bank/list` → `bank_list`); use `rpcPath` when the mount path differs. Assert names in `mcp.production.test.ts` — do not assume `mcp.name` in the catalog is the wire name.
2. Merge the module into the host app’s `appActionRegistry` (action registry wiring).
3. Optional: `.meta(mcp.tool({ … }))` on the procedure for tool title/description.
4. Call `registerMcpOnFastify(server, { router, allowedProcedurePaths, createContext })` on the host (prefix defaults to `/api/mcp`). Clients must send `Accept: application/json, text/event-stream` on POST.

## Fastify mount

`@timestate/packages/mcp` exports `registerMcpOnFastify`, which wires `createTimestateMcpRegistrar` to `createMcpHandler` from `@modelcontextprotocol/server`. Pass `allowedProcedurePaths` from `collectMcpAllowedProcedurePaths(appActionRegistry)` and build `createContext` from the MCP `ServerContext` HTTP request (see `createRpcContextFromHttpHeaders` in `@timestate/feature/api-host`).

## Module layout

Fixture procedures and catalogs: [`@timestate/module/mcp/fixture`](../src/module/mcp/fixture/) (nested under [`src/module/mcp/`](../src/module/mcp/AGENTS.md)). Production domains add MCP tools in their module `*.actions.ts` and routers; optional dedicated `src/module/mcp/<domain>/` when a domain needs many MCP-only procedures.

## Production mount

`createServer` in `@timestate/timestate-api` shares the same `appRouter` as `/api/rpc`, passes `collectMcpAllowedProcedurePaths(appActionRegistry)`, and builds MCP context with `createTimestateRpcContextFromHttpHeaders` (session cookies + wired audit/policy/event bus). Shipped tools: **`bank_list`** (`bank/list`) and **`session_whoami`** (`health/session/whoami`).

```bash
pnpm --filter @timestate/timestate-api exec vitest run src/mcp/mcp.production.test.ts
```

## Phase 8 fixture test host

`createMcpTestHost` still mounts `@timestate/module/mcp/fixture` for isolated registrar checks:

```bash
pnpm --filter @timestate/timestate-api exec vitest run src/mcp/mcp.e2e.test.ts
```

Default RPC path segments: `[module, operation]` when `module === resource`, else `[module, resource, operation]` — see `defaultRpcPathForAction` in `@timestate/feature/actions`.

## Related

- [Auth](auth.md) — future MCP/API-key actors in `feature/auth`
- [Permissions](permissions.md) — enforced in handlers when tools call authenticated procedures
