# Auth (Better Auth)

Identity for humans and authorized local MCP clients lives in **`@timestate/feature/auth`**. Authorization stays in [Permissions](permissions.md). Database tables are in [Database](database.md) (`db.auth.schema.ts`, `db.oauth.schema.ts`).

## Decisions

| Topic          | Choice                                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Library        | [Better Auth](https://www.better-auth.com/) 1.7.29                                                                            |
| Layer          | **`feature/auth`** — not `packages` (product mechanics on top of `packages/db`)                                               |
| Persistence    | Drizzle adapter → Postgres (`user`, `session`, `account`, `verification`, OAuth provider tables and JWKS)                     |
| Roles          | Better Auth **Admin** plugin — `user.role` (comma-separated); default `user`; product policy in [Permissions](permissions.md) |
| HTTP           | `createAuthNodeHandler` from `feature/auth` — Node adapter available for hosts that mount native Better Auth routes           |
| Browser client | `@timestate/timestate-web` → `timestateRpcCall` + `auth-api.ts` on `auth.*` oRPC procedures                                   |
| Server session | `auth.api.getSession` with request headers (RPC and cookie-authenticated MCP)                                                 |
| RPC            | `auth.api.getSession` + `fromNodeHeaders` → `TimestateRpcContext.user`                                                        |
| MCP OAuth      | Better Auth MCP/OAuth provider, S256 PKCE code flow, explicit local client registration and consent; no DCR or refresh grant. |

## Environment

| Variable             | Role                                                      |
| -------------------- | --------------------------------------------------------- |
| `BETTER_AUTH_SECRET` | Encryption secret (32+ characters)                        |
| `BETTER_AUTH_URL`    | Public base URL of the app (e.g. `http://localhost:4001`) |

See [Environment](environment.md). The host app’s `.env.example` should document `BETTER_AUTH_*` when you add an app.

## Create the auth instance (app bootstrap)

```ts
import { createTimestateAuth } from "@timestate/feature/auth";
import { timestateApiBrowserOrigins } from "@timestate/packages-config";

const auth = createTimestateAuth({
  db: database.db,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.BETTER_AUTH_URL, ...timestateApiBrowserOrigins(env)],
});
```

## Email and password through oRPC

The Fastify API exposes `auth.signUp`, `auth.signIn`, `auth.session`, and `auth.signOut` under `/api/rpc`. Send POST requests using the existing oRPC input envelope. The `body` fields are:

| Procedure      | Body                        | Result                                    |
| -------------- | --------------------------- | ----------------------------------------- |
| `auth.signUp`  | `name`, `email`, `password` | Account created and session cookie issued |
| `auth.signIn`  | `email`, `password`         | Session cookie issued                     |
| `auth.session` | Empty                       | Current user ID and roles, or null        |
| `auth.signOut` | Empty                       | Session revoked and cookies cleared       |

The auth feature delegates credential operations to Better Auth's HTTP handler so its validation, origin checks and cookie handling run. oRPC forwards each `Set-Cookie` header separately. Session tokens stay in HTTP cookies. Clients must send the cookies on subsequent RPC calls. Postgres must have the existing auth migrations applied, and there is no seeded application user.

### Browser SPA (cross-origin)

The dedicated [Auth app](auth-app.md) on port **4008** owns browser sign-in, sign-up and personal account. Web (4000) and Console (4007) redirect protected destinations there; the central API remains on 4001. Configure:

| Variable (API host)        | Role                                                          |
| -------------------------- | ------------------------------------------------------------- |
| `BETTER_AUTH_URL`          | Public API base (`http://localhost:4001`)                     |
| `TIMESTATE_WEB_ORIGIN`     | Web CORS/trusted origin (default `http://localhost:4000`)     |
| `TIMESTATE_CONSOLE_ORIGIN` | Console CORS/trusted origin (default `http://localhost:4007`) |
| `TIMESTATE_AUTH_ORIGIN`    | Auth CORS/trusted origin (default `http://localhost:4008`)    |

All three browser origins are explicitly validated and passed to CORS and Better Auth. RPC auth mutations reject untrusted origins; the browser uses credentialed fetch. Use a consistent `localhost` hostname so the existing HTTP-only API session is shared. Auth return targets are validated absolute URLs for configured app origins and protected paths, not arbitrary redirects. Sign-out revokes the central session; each app revalidates its own guard and cached identity. MCP OAuth uses its existing separate protected API consent flow.

### Optional loopback Nginx gateway

Set `TIMESTATE_GATEWAY_ORIGIN=http://timestate.localhost` (or `https://timestate.localhost` for the trusted local TLS listener) on the API only when using the dedicated local Nginx gateway. Only one exact gateway origin is selected at a time. This exact origin joins the existing three direct browser origins for credentialed CORS, oRPC origin checks and Better Auth trusted origins. Do not use wildcard hosts or trust arbitrary forwarded headers. Keep `BETTER_AUTH_URL=http://localhost:4001` and the API loopback listener unchanged: browser cookies are host-only and sessions on the two hostnames must authenticate separately. The TLS gateway applies the Secure cookie flag without changing the native HTTP API cookie or direct OAuth issuer. The gateway does not expose MCP, MCP OAuth or discovery routes; existing local MCP clients continue using their original issuer/resource unchanged. See [MCP](mcp.md).

Supply an explicit `BETTER_AUTH_SECRET` in production, including when starting the Compose API profile. The built-in secret is for local development and tests.

## RPC session

```ts
import { resolveRpcUser } from "@timestate/feature/auth";

const user = await resolveRpcUser(auth, request.headers);
```

`user` includes **`id`** and **`roles`** parsed from Better Auth. Use directly with `appPermissionPolicy.can(context.user, …)` — same shape as `PermissionSubject`.

**Smoke:** `POST /api/rpc/health/session/whoami` with oRPC body `{"json":{"query":{},"params":{},"body":{}}}` and a session cookie should return `data.authenticated` and `data.userId`.

## Local MCP OAuth actor

The Better Auth MCP plugin provides OAuth discovery, login/consent and authorization-code PKCE exchange for the canonical local resource `http://localhost:4001/api/mcp`. The provider issues five-minute JWTs, verified against local JWKS and restricted to the resource, an active session/user/client, matching consent, current role, and requested scopes. Direct administrator-only registration at `/mcp-auth/clients` accepts native loopback callback URLs. Public dynamic registration and the session JWT endpoint are disabled; no refresh grant is issued. Individual JWT revocation is not supported upstream, but revocation of the underlying session stops access immediately. See [MCP](mcp.md) for setup and tool counts.

## Regenerate schema

```bash
pnpm dlx @better-auth/cli generate --config src/feature/auth/auth.cli.ts \
  --output src/packages/db/src/db.auth.schema.ts -y
```

Rename exports to `authUser`, `authSession`, … if the CLI overwrites with `user`, `session`.

## Migrations

```bash
export DATABASE_URL=postgresql://timestate:localdev@localhost:4003/timestate
pnpm --filter @timestate/packages-db db:generate
pnpm --filter @timestate/packages-db db:migrate
```

## Related

- [Libraries](libraries.md) — layer rules
- [oRPC](rpc.md) — `context.user`, `unauthorizedResponse`
