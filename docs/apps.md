# Apps

Runnable packages live under `src/apps/`.

| Package                        | Role                                                                       |
| ------------------------------ | -------------------------------------------------------------------------- |
| `@timestate/timestate-api`     | Public HTTP API (auth, oRPC, REST) — [Timestate API](timestate-api.md)     |
| `@timestate/timestate-web`     | Browser SPA (Vite, TanStack Router) — [Web app](web-app.md)                |
| `@timestate/timestate-auth`    | Central sign-in and personal account CSR SPA — [Auth app](auth-app.md)     |
| `@timestate/timestate-console` | Operator admin SPA (Vite, TanStack Router) — [Console app](console-app.md) |
| `@timestate/timestate-worker`  | Background jobs (pg-boss) — [Worker app](worker.md)                        |

To add another app:

1. Record its purpose, runtime, entry point, and dependencies in a short guide. Link it from the [index](README.md).
2. Create a private `@timestate/<name>` package under `src/apps/<name>`. The workspace glob already includes that location.
3. Extend the shared app config and keep any source alias local to the app. See [TypeScript](typescript.md).
4. Define `dev`, `build`, `check-types`, and `test` scripts. Use [shared environment validation](environment.md) when needed.
5. Run `pnpm install` and follow [verification](verification.md).

### Timestate API (`@timestate/timestate-api`)

Thin **Fastify host**. Domain code stays in `@timestate/module`, `@timestate/feature`, and `@timestate/packages`; the app creates the server and registers plugins/routes. Name files by **role** (`main.ts`, …). Do not prefix symbols with `timestate` or `api` in code — the package name is enough.

| File / folder  | Role                                                                          |
| -------------- | ----------------------------------------------------------------------------- |
| `src/main.ts`  | `getTimestateApiRuntime` → `startServer` — policy + audit from `src/runtime/` |
| `src/actions/` | Merges `@timestate/module/*` action catalogs into the app registry            |
| `src/runtime/` | Drizzle audit recorder, optional fixture events stack, API singleton          |
| `src/server/`  | `createServer` + `listenFastify` — mount oRPC, no domain logic                |
| `src/rpc/`     | `appRouter`, `createTimestateRpcContext` — procedures live in `module/*`      |
| `src/wiring/`  | Phase-local harness routers/tests only (not on production `appRouter`)        |

App **root**: short role names (`main.ts`, `index.ts`). **Nested folders**: **`<area>.<role>.ts`** ([Libraries](libraries.md#srcpackages-file-names)) — e.g. `rpc.router.ts`, `server.client.ts`.

See [Timestate API](timestate-api.md).

### Web (`@timestate/timestate-web`)

Thin **Vite SPA** — UI only; domain logic and HTTP APIs stay in modules/features and `timestate-api`. File-based routes under `src/routes/`; TanStack Query at the root in `main.tsx`.

| File / folder    | Role                                         |
| ---------------- | -------------------------------------------- |
| `src/main.tsx`   | React root, `QueryClient`, `RouterProvider`  |
| `src/router.tsx` | `createRouter` + route tree registration     |
| `src/routes/`    | File routes (`__root.tsx`, `index.tsx`, …)   |
| `src/env.ts`     | Validated `import.meta.env` (config package) |

See [Web app](web-app.md).

### Console (`@timestate/timestate-console`)

Thin **Vite SPA** for operators — central Auth redirect, role-gated shell, Management and System sections. Same API and Better Auth cookies as the product web app.

| File / folder    | Role                                        |
| ---------------- | ------------------------------------------- |
| `src/main.tsx`   | React root, `QueryClient`, `RouterProvider` |
| `src/router.tsx` | `createRouter` + route tree                 |
| `src/routes/`    | File routes (`sign-in`, `dashboard`, …)     |
| `src/env.ts`     | Validated `import.meta.env`                 |

See [Console app](console-app.md).

### Auth (`@timestate/timestate-auth`)

Central Vite CSR SPA on port 4008. Owns sign-in, sign-up and personal Account/Activity/Notifications routes. The Web and Console use the same API cookie and validate cross-app return targets. No SSR or separate authentication backend. See [Auth app](auth-app.md).
