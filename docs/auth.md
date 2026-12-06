# Auth (Better Auth)

Identity for humans (later SSO, MCP, and service actors) lives in **`@timestate/feature/auth`**. Authorization stays in [Permissions](permissions.md). Database tables are in [Database](database.md) (`db.auth.schema.ts`).

## Decisions

| Topic          | Choice                                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Library        | [Better Auth](https://www.better-auth.com/)                                                                                   |
| Layer          | **`feature/auth`** — not `packages` (product mechanics on top of `packages/db`)                                               |
| Persistence    | Drizzle adapter → Postgres (`user`, `session`, `account`, `verification`)                                                     |
| Roles          | Better Auth **Admin** plugin — `user.role` (comma-separated); default `user`; product policy in [Permissions](permissions.md) |
| HTTP           | `createAuthNodeHandler` from `feature/auth` — mount `/api/auth/*` in the host app’s HTTP server                               |
| Browser client | Deferred with UI — use Better Auth HTTP API (`/api/auth/*`) or a future front-end                                             |
| Server session | `auth.api.getSession` with request headers (RPC/MCP)                                                                          |
| RPC            | `auth.api.getSession` + `fromNodeHeaders` → `TimestateRpcContext.user`                                                        |
| Future         | SSO / MCP / AI as extra **actor strategies** inside `feature/auth` (not separate packages)                                    |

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

## Mount routes

Wire Better Auth on the host app (e.g. delegate `/api/auth/*` to `createAuthNodeHandler(auth)`). No runnable app ships in the repo yet — see [Apps](apps.md).

### First login

There is **no seeded app user**. Postgres `timestate` / `localdev` is **database** access only, not the app login. After you add a host app, sign up via **`POST /api/auth/sign-up/email`** (Better Auth) with Postgres and migrations in place — [Database](database.md).

## RPC session

```ts
import { resolveRpcUser } from "@timestate/feature/auth";

const user = await resolveRpcUser(auth, request.headers);
```

`user` includes **`id`** and **`roles`** parsed from Better Auth. Use directly with `appPermissionPolicy.can(context.user, …)` — same shape as `PermissionSubject`.

**Smoke (when a host app exists):** `POST /api/rpc/health/session/whoami` with oRPC body `{"json":{"query":{},"params":{},"body":{}}}` and a session cookie should return `data.authenticated` and `data.userId`.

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
