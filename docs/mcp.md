# MCP (Model Context Protocol)

Expose selected oRPC procedures as **MCP tools** on Web at **`/api/mcp`**, using [`@orpc/mcp`](https://orpc.dev/docs/integrations/mcp) and [`@modelcontextprotocol/server`](https://modelcontextprotocol.io). Business logic stays in [modules](libraries.md) and [oRPC](rpc.md) handlers.

## Decisions

| Topic          | Choice                                                                   |
| -------------- | ------------------------------------------------------------------------ |
| Router         | Same `appRouter` as `/api/rpc`                                           |
| Exposure       | Opt-in per [action](actions.md): `mcp: { enabled: true, … }`             |
| Allowlist      | `collectMcpAllowedProcedurePaths(appActionRegistry)`                     |
| Package        | `@timestate/packages/mcp` — registrar + path filter (no feature imports) |
| Transport      | `createMcpHandler` (stateless HTTP) on Next `app/api/mcp`                |
| Auth           | Forwards HTTP cookies/headers into `TimestateRpcContext` (Better Auth)   |
| Standalone app | Not in scope — mount on web first                                        |

## Enable a tool

1. In the module’s `*.actions.ts`, set `mcp.enabled: true` (optional `name`, `readOnly`, `rpcPath`).
2. Merge the module into `appActionRegistry` in `src/apps/web/src/core/runtime/app-actions.ts`.
3. Optional: `.meta(mcp.tool({ … }))` on the procedure for tool title/description.
4. Rebuild web; call `POST /api/mcp` per MCP streamable HTTP.

**Smoke:** `./src/infra/scripts/compose-verify-web-mcp.sh` (Docker web on :4001). Vitest: `WEB_E2E_BASE_URL=http://localhost:4001 pnpm --filter @timestate/web test -- src/core/mcp/mcp.e2e.test.ts`.

Default RPC path segments: `[module, operation]` when `module === resource`, else `[module, resource, operation]` — see `defaultRpcPathForAction` in `@timestate/feature/actions`.

## Related

- [Auth](auth.md) — future MCP/API-key actors in `feature/auth`
- [Permissions](permissions.md) — enforced in handlers when tools call authenticated procedures
