# Web app (`@timestate/timestate-web`)

Browser **SPA** under `src/apps/timestate-web`: React 19, Vite, TanStack Router (file routes), TanStack Query, Tailwind CSS v4. **No SSR** — API stays on [`@timestate/timestate-api`](timestate-api.md).

## Architecture

```text
Browser → @timestate/timestate-web (port 4000)
              fetch(credentials) → @timestate/timestate-api (port 4001) /api/rpc
```

The SPA calls the API on a **separate origin** in local dev. `TIMESTATE_WEB_ORIGIN` on the API enables CORS and Better Auth `trustedOrigins` for credentialed cookies — see [Auth](auth.md#browser-spa-cross-origin).

## Typed API client

| Piece              | Location                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| `timestateRpcCall` | `src/lib/timestate-client.ts` — oRPC input shell, `credentials: "include"`, unwraps `{ json: envelope }` |
| Locale headers     | `apiRequestHeaders` in `src/lib/request-intl.ts` → `buildTimestateRequestHeaders`                        |
| Envelope → UI copy | `envelopeFeedbackMessage` / `parseEnvelopeResponse` in `src/lib/envelope-feedback.ts`                    |
| Auth procedures    | `src/lib/auth-api.ts` — `signUp`, `signIn`, `signOut`, `fetchAuthSession`                                |
| Session query      | `authSessionQueryOptions` in `src/lib/auth-query.ts`                                                     |

Client env: `parseWebClientEnv` / **`VITE_API_ORIGIN`** (default `http://localhost:4001`).

## Auth routes

Locale-aware screens under `src/routes/$locale/`:

| Route     | Role                                                            |
| --------- | --------------------------------------------------------------- |
| `sign-in` | Email/password sign-in; localized `AUTH_REJECTED` feedback      |
| `sign-up` | Registration                                                    |
| `account` | Protected — `beforeLoad` redirects anonymous users to `sign-in` |
| Home      | Links to auth screens                                           |

TanStack Query invalidates `["auth", "session", locale]` after sign-in, sign-up, and sign-out.

## Local dev

```bash
cp src/apps/timestate-web/.env.example src/apps/timestate-web/.env   # optional
cp src/apps/timestate-api/.env.example src/apps/timestate-api/.env
pnpm --filter @timestate/timestate-api dev   # 4001 — Postgres auth migrations required
pnpm --filter @timestate/timestate-web dev             # 4000
```

Open `http://localhost:4000`. Ensure API `.env` includes `TIMESTATE_WEB_ORIGIN=http://localhost:4000` (default).

### Browser verification (auth)

1. **Sign up** — `/en-IN/sign-up` with a new email → lands on `/en-IN/account` with user id.
2. **Refresh** — reload `/en-IN/account`; session persists (HTTP-only cookie on API origin).
3. **Sign out** — returns to sign-in; `/en-IN/account` redirects to sign-in.
4. **Invalid credentials** — sign-in with wrong password shows localized rejection (not a generic network error).
5. **Protected route** — visit `/en-IN/account` while signed out → redirect to sign-in with `redirect` search param.

## Bank screens

See [Bank domain](bank.md).

| Route                | Role                                     |
| -------------------- | ---------------------------------------- |
| `/$locale/banks`     | List via `bank/list` RPC + session       |
| `/$locale/banks/new` | Create via `bank/create` (admin session) |

| Piece            | Location                                                                       |
| ---------------- | ------------------------------------------------------------------------------ |
| RPC client       | `src/lib/bank-api.ts` — `timestateRpcCall` to `bank/list` and `bank/create`    |
| Optional fixture | `VITE_ENABLE_BANK_FIXTURE=true` → `src/fixture/*` and role switcher (dev only) |

### Browser verification (bank)

1. Run API + Postgres migrations and web dev (`TIMESTATE_WEB_ORIGIN` on API, `VITE_API_ORIGIN` on web).
2. Sign up / sign in; set **`admin`** on the user’s `role` in Postgres (or via Better Auth Admin) for create.
3. Create a bank at `/en-IN/banks/new` → list at `/en-IN/banks` shows the row after refresh.
4. User without `admin` sees forbidden on create; anonymous users redirect to sign-in on `/banks/new`.
5. Locale switch (`/hi-IN/banks`) keeps `Timestate-Locale` on RPC calls.

**Automated:** `pnpm --filter @timestate/timestate-web test` (`banks.route.test.tsx`, fixture handler tests when fixture enabled).

## Scripts

| Script        | Role                         |
| ------------- | ---------------------------- |
| `dev`         | Vite dev server on **4000**  |
| `build`       | Production bundle to `dist/` |
| `preview`     | Serve `dist/` on **4000**    |
| `check-types` | `tsc --noEmit`               |
| `test`        | Vitest (jsdom)               |

## Routing

File routes live in `src/routes/`. `vite.config.ts` uses `@tanstack/router-plugin` to emit `src/routeTree.gen.ts` on dev/build — commit the generated file after route changes.

Path alias: `@/*` → `src/*` (Vite + `tsconfig.json`).

Locale paths: `/` redirects to `/en-IN` (default); supported tags in `@timestate/feature-intl`. Layout route `/$locale` mounts **use-intl** `IntlProvider` — see [Internationalization](i18n.md). API calls send `apiRequestHeaders` from the active locale.

Router context carries `queryClient` for protected-route `beforeLoad` session checks (`src/router-context.ts`).

## Docker Compose (profile `web`)

Service **`timestate-web`** in [`src/infra/compose/services/timestate-web`](../src/infra/compose/services/timestate-web/) — nginx serving the Vite `dist/` bundle. Host **`:4000`**. Set **`VITE_API_ORIGIN`** at **image build** time (default `http://localhost:4001` for browser calls to the API on the host).

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose --profile web up -d --build timestate-web
```

Smoke: `src/infra/scripts/compose-verify-timestate-web.sh`

## Related

- [Apps](apps.md) · [Environment](environment.md) · [App containers](compose-apps.md) · [Internationalization](i18n.md) · [Auth](auth.md) · [Errors](errors.md) · [Bank domain](bank.md)
