# Apps

1. Record the app's purpose, framework or runtime, entry point, and any dependencies in its own short guide. Link it from the [index](README.md). Use the request and existing project decisions to establish these details.
2. Create a private `@timestate/<name>` package under `src/apps/<name>`. The workspace glob already includes that location. The package scaffolder is for [libraries](libraries.md).
3. Extend the shared app config and keep any source alias local to the app. See [TypeScript](typescript.md).
4. Define `dev`, `build`, `check-types`, and `test` scripts for the app's runtime. Use [shared environment validation](environment.md) if the app needs environment variables.
5. Run `pnpm install` and follow [verification](verification.md). Try `pnpm --filter @timestate/<name> dev` after building any workspace dependencies that export from `dist/`.

The [Web app](web-app.md) and [Worker app](worker.md) are plain Node.js TypeScript entry points.
