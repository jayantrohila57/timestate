# MCP (Model Context Protocol)

Expose selected oRPC procedures as **MCP tools** (conventionally at **`/api/mcp`**), using [`@orpc/mcp`](https://orpc.dev/docs/integrations/mcp) and [`@modelcontextprotocol/server`](https://modelcontextprotocol.io). Business logic stays in [modules](libraries.md) and [oRPC](rpc.md) handlers.

## Decisions

| Topic     | Choice                                                                   |
| --------- | ------------------------------------------------------------------------ |
| Router    | Same `appRouter` as `/api/rpc`                                           |
| Exposure  | Opt-in per [action](actions.md): `mcp: { enabled: true, … }`             |
| Allowlist | `collectMcpAllowedProcedurePaths(appActionRegistry)`                     |
| Package   | `@timestate/packages/mcp` — registrar + path filter (no feature imports) |
| Transport | `createMcpHandler` (stateless HTTP) on the host app                      |
| Auth      | Forwards HTTP cookies/headers into `TimestateRpcContext` (Better Auth)   |
| Host app  | Mount when you add a package under `src/apps/` — see [Apps](apps.md)     |

## Enable a tool

1. In the module’s `*.actions.ts`, set `mcp.enabled: true` (optional `name`, `readOnly`, `rpcPath`).
2. Merge the module into the host app’s `appActionRegistry` (action registry wiring).
3. Optional: `.meta(mcp.tool({ … }))` on the procedure for tool title/description.
4. Rebuild the host; call `POST /api/mcp` per MCP streamable HTTP.

Default RPC path segments: `[module, operation]` when `module === resource`, else `[module, resource, operation]` — see `defaultRpcPathForAction` in `@timestate/feature/actions`.

## Related

- [Auth](auth.md) — future MCP/API-key actors in `feature/auth`
- [Permissions](permissions.md) — enforced in handlers when tools call authenticated procedures
