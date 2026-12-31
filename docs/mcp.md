# MCP (Model Context Protocol)

The local API exposes registered oRPC procedures at **`http://localhost:4001/api/mcp`** via [`@orpc/mcp`](https://orpc.dev/docs/integrations/mcp) and [`@modelcontextprotocol/server`](https://modelcontextprotocol.io). The same domain handlers, authorization, validation, audit and event contracts serve REST, RPC and MCP.

## Tool surface and access

- **62 tools** are registered from 65 non-Ollama REST operations, excluding account creation, credential sign-in and session sign-out. Those remain ordinary authentication transport; notification SSE is a separate authenticated subscription.
- The Library API uses canonical `library.*` RPC and `/library/*` REST paths. Stable `privateFiles_*` and `stats_*` MCP tool names remain available through a compatibility router composed from the very same domain procedures. See [Library namespace](timestate-api.md#library-namespace).
- The complete tool list is not public. Cookie-authenticated users discover up to 33 (`viewer`), 49 (`user`) or 62 (`admin`) tools. The same role and ownership restrictions apply to calls.
- Bearer access additionally requires OAuth scopes. `mcp:read` permits read operations authorized by the user's role; `mcp:write` adds authorized mutations; `mcp:admin` adds administrative tools only for an actual administrator. Consent never elevates roles.
- Anonymous clients receive an RFC 9728 `401` challenge with protected-resource metadata instead of tool discovery. Invalid or expired tokens are rejected. Neither credential exchange nor raw tokens are exposed as tools.
- MCP and its authorization routes are loopback-only. The host checks peer, Host and Origin. Do not publish them through a proxy or forward them externally. The native Web development proxy forwards only browser auth/JSON/SSE routes; MCP transport and discovery are available only at the canonical direct API origin.

## OAuth setup (Better Auth 1.7.29)

Apply the database migrations from [Auth](auth.md#migrations) before starting the API. Use the canonical local API URL when registering and requesting access. See official [Better Auth MCP plugin](https://better-auth.com/docs/plugins/mcp) documentation for the provider integration.

| Item                                  | Local endpoint or setting                                                                                                                             |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| MCP protected resource / audience     | `http://localhost:4001/api/mcp`                                                                                                                       |
| RFC 9728 protected-resource discovery | `GET /.well-known/oauth-protected-resource/api/mcp`                                                                                                   |
| Authorization-server discovery        | `GET /.well-known/oauth-authorization-server/api/auth`                                                                                                |
| Public keys                           | `GET /api/auth/jwks`                                                                                                                                  |
| Authorization                         | `GET /api/auth/oauth2/authorize`                                                                                                                      |
| Token exchange                        | `POST /api/auth/oauth2/token`                                                                                                                         |
| Local client registration             | `POST /mcp-auth/clients` (administrator cookie and exact local Origin required)                                                                       |
| Login / consent                       | `/mcp-auth/login`, `/mcp-auth/consent`                                                                                                                |
| Scopes                                | `mcp:read`, `mcp:write`, `mcp:admin`                                                                                                                  |
| Grant                                 | Authorization code with S256 PKCE; explicit consent; no dynamic client registration (DCR), refresh grant or client secret for a native public client. |

Register the native client explicitly with an authenticated admin request from the local API origin. Body: `{"name":"Local MCP client","redirectUri":"http://127.0.0.1:8765/callback"}`. Use a real loopback callback port listening in the client. The response returns its client ID, redirect URI and scope; no client secret. The callback must be loopback HTTP with a port. A non-admin request is denied.

Start authorization in the client with `response_type=code`, client ID, registered `redirect_uri`, requested `scope`, random `state`, S256 `code_challenge`, `code_challenge_method=S256`, and `resource=http://localhost:4001/api/mcp`. Follow the signed login/consent flow and verify the callback state. Exchange the returned code at the token endpoint using the matching client ID, redirect URI, PKCE verifier and resource. Send the access token in `Authorization: Bearer …` on MCP requests; never log it. Use `Accept: application/json, text/event-stream` and standard JSON-RPC MCP initialization/tool messages.

The five-minute JWT must have a valid signature, issuer, audience and expiry, an active session and user, an enabled resource-linked client, and matching durable consent. Each request re-checks the subject and roles. Revoking the underlying session immediately rejects subsequent access. The upstream provider does not support individually revoking a JWT through the token-revocation endpoint; revoke the session or expire the token instead. Reauthorize when access expires.

## Enable a tool

1. In the owning module's `*.actions.ts`, set `mcp.enabled: true` and an appropriate `readOnly` and `rpcPath`. The procedure path determines the wire name unless overridden with MCP tool metadata.
2. Merge the module's catalog into `appActionRegistry`. `collectMcpAllowedProcedurePaths` restricts the registrar to explicitly enabled procedures.
3. Add tool title/description using procedure metadata as needed. The host resolves the active identity, checks role permissions and scopes, and registers only allowed tools for that request.
4. Exercise discovery and calls as the applicable roles, including denial and ownership checks.

Shared transport lives in [`@timestate/packages/mcp`](../src/packages/mcp/); the local OAuth route mounting is in the [API app](../src/apps/timestate-api/src/mcp/). The auth actor strategy resides in [`feature/auth`](../src/feature/auth/), not domain modules. Fixture tools remain isolated under [`module/mcp/fixture`](../src/module/mcp/fixture/).

## Verification

Local synthetic verification exercised all 62 tools and 75 schema checks; cookie role discovery was 33/49/62. OAuth authorization code + PKCE passed 27/27 synthetic assertions, including signed login/consent, resource-bound bearer, role and scope restrictions, invalid signature, signed wrong-audience and expired JWT rejection, wrong verifier and resource, denied consent, explicit admin registration, DCR absent, and rejection after session revocation. This is a local verification snapshot, not remote deployment.

```bash
pnpm --filter @timestate/timestate-api exec vitest run src/mcp/mcp.production.test.ts
pnpm --filter @timestate/timestate-api exec vitest run src/mcp/mcp.e2e.test.ts
```

See [Auth](auth.md), [Permissions](permissions.md) and [Integration](integration.md).

Future authenticated tool invocations record one owner-scoped audit event at the actual MCP procedure interceptor, with an allowlisted procedure path and outcome only. Tool arguments, output payloads, credentials and historical calls are never reconstructed.
