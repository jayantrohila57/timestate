# Console app (`@timestate/timestate-console`)

Operator **admin SPA** under `src/apps/timestate-console`: React 19, Vite, TanStack Router + Query, Tailwind v4. Calls the same [`@timestate/timestate-api`](timestate-api.md) as the product web app; no server-side domain logic in the console package.

## Architecture

```text
Browser → @timestate/timestate-console (port 4007)
              fetch(credentials) → @timestate/timestate-api (port 4001) /api/rpc
```

Set **`TIMESTATE_CONSOLE_ORIGIN`** on the API (default `http://localhost:4007`) alongside **`TIMESTATE_WEB_ORIGIN`** for CORS and Better Auth — see [Auth](auth.md#browser-spa-cross-origin).

## Scope (v1 scaffold)

- Sign-in with existing Better Auth oRPC procedures (`auth.signIn`, `auth.session`, `auth.signOut`).
- **Admin-only** shell at `/dashboard` (requires `admin` in `user.role`).
- Placeholder home for future operator tools (user/role management, audit views, health).

Product users stay on [`@timestate/timestate-web`](web-app.md); this app is not linked from the public SPA.

## Typed API client

Same pattern as the web app: `timestateRpcCall` with `credentials: "include"`, validated **`VITE_API_ORIGIN`** via `@timestate/packages-config/timestate-console`.

## Local dev

```bash
cp src/apps/timestate-console/.env.example src/apps/timestate-console/.env   # optional
cp src/apps/timestate-api/.env.example src/apps/timestate-api/.env
pnpm --filter @timestate/timestate-api dev      # 4001
pnpm --filter @timestate/timestate-console dev  # 4007
```

Ensure API `.env` includes `TIMESTATE_CONSOLE_ORIGIN=http://localhost:4007`.

### Smoke

1. Assign `admin` on a test user’s `user.role` in Postgres (no role UI yet).
2. **Sign in** at `http://localhost:4007/sign-in` → redirects to `/dashboard`.
3. **Non-admin** session → `/forbidden` after sign-in.
4. **Sign out** → `/sign-in`; `/dashboard` redirects to sign-in.

## Related

- [Apps](apps.md) · [Auth](auth.md) · [Permissions](permissions.md)
