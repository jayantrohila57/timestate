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

const auth = createTimestateAuth({
  db: database.db,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.BETTER_AUTH_URL],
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

`@timestate/timestate-web` runs on **port 4000** and calls the API on **4001**. Configure:

| Variable (API host)    | Role                                                                 |
| ---------------------- | -------------------------------------------------------------------- |
| `BETTER_AUTH_URL`      | Public API base (e.g. `http://localhost:4001`)                       |
| `TIMESTATE_WEB_ORIGIN` | SPA origin for CORS + Better Auth `trustedOrigins` (default `:4000`) |

The API reflects `TIMESTATE_WEB_ORIGIN` in CORS (`registerTimestateBrowserCors`) and passes it to `createAuthRpcRouter` `clientOrigins`. Auth mutations reject `Origin` values outside `{ BETTER_AUTH_URL origin, TIMESTATE_WEB_ORIGIN }`.

The browser client uses **`fetch(..., { credentials: "include" })`** so session cookies set by the API are stored for the API origin and sent on subsequent `/api/rpc` calls. See [Web app](web-app.md#browser-verification-auth).

**Admin console** (`@timestate/timestate-console`, port **4007**): set **`TIMESTATE_CONSOLE_ORIGIN`** on the API (default `http://localhost:4007`) with the same CORS and `trustedOrigins` rules. See [Console app](console-app.md).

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
