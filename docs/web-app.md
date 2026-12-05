# Web app

`@timestate/web` is a Node.js example in [src/apps/web](../src/apps/web). Its [entry point](../src/apps/web/src/index.ts) validates the environment, then returns a greeting. It has no HTTP server or browser UI.

- `pnpm --filter @timestate/web... build` builds the app and its workspace dependencies. Then `node src/apps/web/dist/index.js` runs the built entry point.
- After building the dependencies, `pnpm --filter @timestate/web dev` runs the entry point with `tsx` in watch mode.
- [Vitest config](../src/apps/web/vitest.config.ts) resolves `@/` to the app's source directory and collects `src/**/*.test.ts`.
