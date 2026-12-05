# @timestate/web

Next.js App Router: UI, `/health`, `/api/auth`, `/api/rpc`.

**Filter:** `@timestate/web`

Guide: [Web app](../../../docs/web-app.md) · layout: [Apps § Web source](../../../docs/apps.md#web-source-layout-timestateweb)

## Layout

No `web` prefix in code — the package name is enough. Nest by area under `core/` and `shared/`; files are named by role (`env.ts`, `router.ts`, `greet.ts`).

| Path                 | Exports                         |
| -------------------- | ------------------------------- |
| `src/core/env/`      | `envSchema`, `loadEnv`          |
| `src/core/runtime/`  | `getDeps`                       |
| `src/core/rpc/`      | `appRouter`, `createRpcContext` |
| `src/shared/<area>/` | area-specific helpers           |

## Dev

`pnpm --filter @timestate/web dev` (default port **4001**)

## After changes

`pnpm --filter @timestate/web check-types` · `pnpm --filter @timestate/web build` · repo root `pnpm verify`
