# Web app

`@timestate/web` is the **Next.js** app in [src/apps/web](../src/apps/web) (App Router). It serves the browser UI, **`GET /health`** for Compose/load balancers, Better Auth at **`/api/auth/*`** ([Auth](auth.md)), and oRPC at **`/api/rpc`** ([oRPC](rpc.md)) with **`health.*`** checks ([Health](health.md), [Ollama](ollama.md) via `health.ai.*`).

| Folder               | Role                                                                            |
| -------------------- | ------------------------------------------------------------------------------- |
| `src/app/`           | Routes and UI (thin — delegate to `core/`)                                      |
| `src/core/<area>/`   | Server wiring — see [Web source layout](apps.md#web-source-layout-timestateweb) |
| `src/shared/<area>/` | App-local helpers                                                               |

Copy [`.env.example`](../src/apps/web/.env.example) to `.env` in the same directory for local overrides.

- `pnpm --filter @timestate/web dev` — Next dev server on `PORT` (default **4001**).
- `pnpm --filter @timestate/web build` — production build (`next build`, standalone output for Docker).
- `pnpm --filter @timestate/web start` — `next start` on `PORT`.
- [Docker](compose-apps.md) — `src/infra/compose/services/web/`.
- [Vitest config](../src/apps/web/vitest.config.ts) resolves `@/` to `src/` and collects `src/**/*.test.ts`.
- **HTTP E2E** — with Compose infra up and web listening: `WEB_E2E_BASE_URL=http://localhost:4001 pnpm --filter @timestate/web test -- src/core/rpc/rpc.e2e.test.ts`. Skips if `/health` is unreachable.

## Related

- [Apps](apps.md) · [Verification](verification.md) · [Logger](logger.md)
