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

Store `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`, `RESEND_API_KEY`, and `AUTH_EMAIL_FROM` as server-only environment variables. Use separate OAuth clients for development (`http://localhost:4001/api/auth/callback/{provider}`) and production (`https://timestate.in/api/auth/callback/{provider}`). Development and production credential files are ignored by Git and owner-only; do not commit secrets. Google production consent remains in testing until the public privacy policy, homepage and authorized domain verification are complete.

See [Environment](environment.md) and the checked-in `.env.example`.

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

## Passwordless authentication through oRPC

| Procedure                | Body                                                            | Result                                                              |
| ------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------- |
| `auth.providers`         | Empty                                                           | Availability of Google, GitHub and magic-link delivery (no secrets) |
| `auth.requestMagicLink`  | `email`, optional `name`, `locale`, optional `returnTo`         | Request accepted; no session before link verification               |
| `auth.startSocialSignIn` | `provider` (`google` / `github`), `locale`, optional `returnTo` | Provider authorization URL and HTTP-only OAuth state cookie         |
| `auth.session`           | Empty                                                           | Current user ID and roles, or null                                  |
| `auth.signOut`           | Empty                                                           | Session revoked and cookies cleared                                 |

The legacy password sign-in, sign-up and password-change handlers are disabled in development and production. Explicit synthetic test fixtures still exercise legacy transport compatibility; no runtime deployment enables them. The public Web account form only offers Google, GitHub and a magic link. Passwordless account creation and sign-in share the same verified-email workflow.

Only the necessary native callbacks are mounted: `GET /api/auth/callback/google`, `GET /api/auth/callback/github` and `GET /api/auth/magic-link/verify`. Better Auth checks state and OAuth identity, hashes and consumes magic tokens once, sets HTTP-only cookies, and links only to an email-verified existing account. Redirects are constrained to the configured Web origin and protected routes. OAuth access tokens are encrypted; no repository/Drive/Gmail scopes are requested.

Production uses the dedicated Resend sending-only key and verified `signin@auth.timestate.in` sender. Local development does not send real email. A separately enabled local-only test mailbox accepts exactly one configured test recipient and stores the generated single-use link in an owner-only, gitignored file. It is forbidden in production and disabled after tests. Existing password-only accounts with unverified email must verify email before a provider is linked; Better Auth securely retires the old unproven password and sessions on verification while keeping the account ID and application records.

### Browser SPA (cross-origin)

The [Web app](web-app.md) on port **4000** owns browser sign-in, sign-up and personal account. Protected destinations navigate to Web sign-in; the central API remains on 4001. Configure:

| Variable (API host)    | Role                                                      |
| ---------------------- | --------------------------------------------------------- |
| `BETTER_AUTH_URL`      | Public API base (`http://localhost:4001`)                 |
| `TIMESTATE_WEB_ORIGIN` | Web CORS/trusted origin (default `http://localhost:4000`) |

The Web browser origin are explicitly validated and passed to CORS and Better Auth. RPC auth mutations reject untrusted origins; the browser uses credentialed fetch. Use a consistent `localhost` hostname so the existing HTTP-only API session is shared. Auth return targets are validated absolute URLs for configured app origins and protected paths, not arbitrary redirects. Sign-out revokes the central session; Web revalidates its guard and cached identity. MCP OAuth uses its existing separate protected API consent flow.

### Direct loopback development

The native Web application uses `http://localhost:4000`; Vite forwards browser auth/JSON/SSE requests to the existing local API. Keep `BETTER_AUTH_URL=http://localhost:4001` and `TIMESTATE_WEB_ORIGIN=http://localhost:4000` in development. Browser requests use the Web origin and host-only cookie; direct MCP issuer and authorization checks remain separate on API port 4001. Production requires its explicitly configured HTTPS origins and secret. Do not trust wildcard hosts or arbitrary forwarded headers.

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
