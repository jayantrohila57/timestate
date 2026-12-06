# @timestate/web

Next.js App Router: UI, `/api/health`, `/api/auth`, `/api/rpc`.

**Filter:** `@timestate/web`

Guide: [Web app](../../../docs/web-app.md) · layout: [Apps § Web source](../../../docs/apps.md#web-source-layout-timestateweb)

## Layout

No `web` prefix in code — the package name is enough. Nest by area under `core/` and `shared/`; files are named by role (`env.ts`, `router.ts`, `greet.ts`).

| Path                     | Exports                                                       |
| ------------------------ | ------------------------------------------------------------- |
| `src/app/(root)/[lang]/` | Localized pages (`lang` = locale tag)                         |
| `src/core/intl/`         | next-intl — [i18n](../../../docs/i18n.md)                     |
| `src/proxy.ts`           | Locale routing (Next.js 16 proxy, not middleware)             |
| `src/core/env/`          | `envSchema`, `loadEnv`                                        |
| `src/core/runtime/`      | `getDeps`                                                     |
| `src/core/rpc/`          | `appRouter`, `handler`, `client`, `server`, `rpc-context`     |
| `src/core/auth/`         | `handler`, `client`, `server` — [Auth](../../../docs/auth.md) |
| `src/shared/auth/`       | sign-in / sign-out UI                                         |
| `src/core/auth/`         | `handler`, `client`, `server` — [Auth](../../../docs/auth.md) |
| `src/shared/auth/`       | sign-in / sign-out UI                                         |
| `src/shared/<area>/`     | area-specific helpers                                         |

## Dev

`pnpm --filter @timestate/web dev` (default port **4001**)

## After changes

`pnpm --filter @timestate/web check-types` · `pnpm --filter @timestate/web build` · repo root `pnpm verify`
