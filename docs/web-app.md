# Web app

`@timestate/web` is a Node.js example in [src/apps/web](../src/apps/web). Its [entry point](../src/apps/web/src/index.ts) loads [app env](../src/apps/web/src/env.ts) (`OLLAMA_BASE_URL`, etc.), serves HTTP on `PORT` (`GET /`, `GET /health`), mounts Better Auth at **`/api/auth/*`** ([Auth](auth.md)) and oRPC at **`/api/rpc`** ([oRPC](rpc.md)) with **`health.*`** dependency checks ([Health](health.md), [Ollama](ollama.md) via `health.ai.*`), and logs startup with [Pino](logger.md). No browser UI yet; Next.js later.

Copy [`.env.example`](../src/apps/web/.env.example) to `.env` in the same directory for local overrides.

- `pnpm --filter @timestate/web... build` builds the app and its workspace dependencies. Then `node src/apps/web/dist/index.js` runs the built entry point.
- [Docker](compose-apps.md) — `src/infra/compose/services/web/`.
- After building the dependencies, `pnpm --filter @timestate/web dev` runs the entry point with `tsx` in watch mode.
- [Vitest config](../src/apps/web/vitest.config.ts) resolves `@/` to the app's source directory and collects `src/**/*.test.ts`.
- **HTTP E2E** — with Compose infra up and web listening (local `pnpm --filter @timestate/web... build` + `node dist/index.js`, or `timestate-web` on `:4001`): `WEB_E2E_BASE_URL=http://localhost:4001 pnpm --filter @timestate/web test -- src/rpc.e2e.test.ts`. Skips if `/health` is unreachable.
