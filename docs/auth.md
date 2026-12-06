# Auth (Better Auth)

Identity for humans (later SSO, MCP, and service actors) lives in **`@timestate/feature/auth`**. Authorization stays in [Permissions](permissions.md). Database tables are in [Database](database.md) (`db.auth.schema.ts`).

## Decisions

| Topic          | Choice                                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Library        | [Better Auth](https://www.better-auth.com/)                                                                                   |
| Layer          | **`feature/auth`** — not `packages` (product mechanics on top of `packages/db`)                                               |
| Persistence    | Drizzle adapter → Postgres (`user`, `session`, `account`, `verification`)                                                     |
| Roles          | Better Auth **Admin** plugin — `user.role` (comma-separated); default `user`; product policy in [Permissions](permissions.md) |
| HTTP           | Next.js `app/api/auth/[...all]/route.ts` via `toNextJsHandler` (`core/auth/handler.ts`), `runtime: nodejs`                    |
| Browser client | `getAuthClient()` — `better-auth/react` + Admin client plugin                                                                 |
| RSC / actions  | `getServerSession()`, `signOutOnServer()` — `auth.api.*` with `headers()`; `nextCookies()` on web bootstrap                   |
| RPC            | `auth.api.getSession` + `fromNodeHeaders` → `TimestateRpcContext.user`                                                        |
| Future         | SSO / MCP / AI as extra **actor strategies** inside `feature/auth` (not separate packages)                                    |

## Environment

| Variable             | Role                                                      |
| -------------------- | --------------------------------------------------------- |
| `BETTER_AUTH_SECRET` | Encryption secret (32+ characters)                        |
| `BETTER_AUTH_URL`    | Public base URL of the app (e.g. `http://localhost:4001`) |

See [Environment](environment.md). Web [.env.example](../src/apps/web/.env.example) includes placeholders.

## Create the auth instance (app bootstrap)

```ts
import { createTimestateAuth } from "@timestate/feature/auth";

const auth = createTimestateAuth({
  db: database.db,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.BETTER_AUTH_URL],
  enableNextCookies: true,
});
```

`enableNextCookies` is **web-only** (Server Actions / RSC cookie writes). Worker and CLI stubs leave it off.

## Mount routes

Thin Route Handler re-exports `getAuthRouteHandler()` from `src/apps/web/src/core/auth/handler.ts` (`GET` / `POST` / …).

Sign-up / sign-in UI: `app/(root)/[lang]/auth/sign-up/`, `…/sign-in/` (`shared/auth/sign-up-form.tsx`, `sign-in-form.tsx`).

### First login (Docker — preferred)

There is **no seeded app user**. Postgres `timestate` / `localdev` is **database** access only, not the app login.

1. Build and start web on Compose — [App containers](compose-apps.md) (`timestate-web` on **4001**). Copy `services/web/.env` from `.env.example`; keep **`BETTER_AUTH_URL=http://localhost:4001`** when you open the app on the host.
2. Browser: **`http://localhost:4001/en-IN/auth/sign-up`** → name, email, password (≥8 chars). Or run `./src/infra/scripts/compose-verify-web-auth.sh` after the container is up.
3. Sign in at **`/en-IN/auth/sign-in`** with the same email and password.

## RPC session

```ts
import { resolveRpcUser } from "@timestate/feature/auth";

const user = await resolveRpcUser(auth, request.headers);
```

`user` includes **`id`** and **`roles`** parsed from Better Auth. Use directly with `appPermissionPolicy.can(context.user, …)` — same shape as `PermissionSubject`.

**Smoke:** `POST /api/rpc/health/session/whoami` with oRPC body `{"json":{"query":{},"params":{},"body":{}}}` returns `data.authenticated` and `data.userId` from the session cookie (same resolution as RPC handlers). Covered by `./src/infra/scripts/compose-verify-web-auth.sh`.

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
