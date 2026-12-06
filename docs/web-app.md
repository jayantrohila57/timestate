# Web app (`@timestate/web`)

Browser **SPA** under `src/apps/web`: React 19, Vite, TanStack Router (file routes), TanStack Query, Tailwind CSS v4. **No SSR** — API stays on [`@timestate/timestate-api`](timestate-api.md).

## Architecture

```text
Browser → @timestate/web (port 4000)
              (future) calls → @timestate/timestate-api (port 4001)
```

Auth, oRPC, MCP, and WebSocket are not wired in the foundation scaffold.

## Local dev

```bash
cp src/apps/web/.env.example src/apps/web/.env   # optional
pnpm --filter @timestate/web dev
```

Open `http://localhost:4000`. Client env is validated via `parseWebClientEnv` from `@timestate/packages-config/web` ([`web.env.ts`](../src/packages/config/src/apps/web.env.ts); `VITE_API_ORIGIN`, default `http://localhost:4001`).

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

Locale paths: `/` redirects to `/en-IN` (default); supported tags in `@timestate/feature-intl`. Layout route `/$locale` mounts **use-intl** `IntlProvider` — see [Internationalization](i18n.md). When calling the API, pass `apiRequestHeaders` from `src/lib/request-intl.ts` so the host can localize envelope messages.

## Docker Compose (profile `web`)

Service **`timestate-web`** in [`src/infra/compose/services/timestate-web`](../src/infra/compose/services/timestate-web/) — nginx serving the Vite `dist/` bundle. Host **`:4000`**. Set **`VITE_API_ORIGIN`** at **image build** time (default `http://localhost:4001` for browser calls to the API on the host).

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose --profile web up -d --build timestate-web
```

Smoke: `src/infra/scripts/compose-verify-timestate-web.sh`

## Related

- [Apps](apps.md) · [Environment](environment.md) · [App containers](compose-apps.md) · [Internationalization](i18n.md) (future UI copy)
