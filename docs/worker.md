# Worker app

`@timestate/worker` is a minimal Node.js worker in [src/apps/worker](../src/apps/worker). Its [entry point](../src/apps/worker/src/index.ts) prints `hello world` to the console. No environment file or HTTP server.

- `pnpm --filter @timestate/worker dev` — run with `tsx` in watch mode.
- `pnpm --filter @timestate/worker build` then `node src/apps/worker/dist/index.js` — run the compiled entry point.
