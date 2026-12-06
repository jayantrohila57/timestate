# Web app

`@timestate/web` is the **Next.js** app in [src/apps/web](../src/apps/web) (App Router). It serves the browser UI, **`GET /api/health`** for Compose/load balancers, Better Auth at **`/api/auth/*`** ([Auth](auth.md)), oRPC at **`/api/rpc`** ([oRPC](rpc.md)), and [MCP](mcp.md) at **`/api/mcp`** with **`health.*`** checks ([Health](health.md), [Ollama](ollama.md) via `health.ai.*`).

| Folder                   | Role                                                                              |
| ------------------------ | --------------------------------------------------------------------------------- |
| `src/app/(root)/[lang]/` | Localized UI — `lang` segment ([Internationalization](i18n.md))                   |
| `src/app/api/`           | API routes — auth, rpc, health (no locale prefix)                                 |
| `src/core/rpc/`          | oRPC router, fetch handler, browser + RSC clients — [oRPC](rpc.md)                |
| `src/core/auth/`         | Better Auth handler, react client, RSC session — [Auth](auth.md)                  |
| `src/core/<area>/`       | Other server wiring — [Web source layout](apps.md#web-source-layout-timestateweb) |
| `src/core/intl/`         | next-intl `routing`, `request`, `navigation`                                      |
| `src/proxy.ts`           | Locale redirects (Next.js 16 **proxy**)                                           |
| `src/shared/<area>/`     | App-local helpers (e.g. locale switcher)                                          |

Default locale URL: `/en-IN`. Messages and regional formats come from `@timestate/feature/intl`.

Copy [`.env.example`](../src/apps/web/.env.example) to `.env` in the same directory for local overrides.

- `pnpm --filter @timestate/web dev` — Next dev server on `PORT` (default **4001**).
- `pnpm --filter @timestate/web build` — production build (`next build`, standalone output for Docker).
- `pnpm --filter @timestate/web start` — `next start` on `PORT`.
- [Docker](compose-apps.md) — `src/infra/compose/services/web/`.
- [Vitest config](../src/apps/web/vitest.config.ts) resolves `@/` to `src/` and collects `src/**/*.test.ts`.
- **HTTP E2E** — with Compose infra up and web listening: `WEB_E2E_BASE_URL=http://localhost:4001 pnpm --filter @timestate/web test -- src/core/rpc/rpc.e2e.test.ts`. Skips if `/api/health` is unreachable.

## Related

- [Apps](apps.md) · [Verification](verification.md) · [Logger](logger.md)
