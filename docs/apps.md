# Apps

There are **no runnable app packages** in `src/apps/` right now — only [README](../src/apps/README.md). Libraries, modules, and features are ready for a new host.

1. Record the app's purpose, framework or runtime, entry point, and any dependencies in its own short guide. Link it from the [index](README.md).
2. Create a private `@timestate/<name>` package under `src/apps/<name>`. The workspace glob already includes that location. The package scaffolder is for [libraries](libraries.md).
3. Extend the shared app config and keep any source alias local to the app. See [TypeScript](typescript.md).
4. Define `dev`, `build`, `check-types`, and `test` scripts for the app's runtime. Use [shared environment validation](environment.md) if the app needs environment variables.
5. Run `pnpm install` and follow [verification](verification.md). Try `pnpm --filter @timestate/<name> dev` after building any workspace dependencies that export from `dist/`.

### Suggested layout (public API host)

When you reintroduce a web-style app, nest by area under `src/core/` and name files by **role** (`env.ts`, `router.ts`, `handler.ts`). Do not prefix symbols with `web` — the package name `@timestate/web` (or your choice) is enough.

| Folder              | Typical files                                          |
| ------------------- | ------------------------------------------------------ |
| `src/core/env/`     | `env.ts` (`envSchema`, `loadEnv`)                      |
| `src/core/runtime/` | `deps.ts` (`getDeps`)                                  |
| `src/core/rpc/`     | `router.ts`, `rpc-context.ts`, `handler.ts`            |
| `src/core/auth/`    | `handler.ts` (Better Auth mount)                       |
| `src/core/mcp/`     | `handler.ts` (optional MCP mount)                      |
| `src/http/`         | Fetch bridge if using `node:http` + oRPC Fetch adapter |
