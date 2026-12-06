# Apps

Runnable packages live under `src/apps/`.

| Package                    | Role                                                                  |
| -------------------------- | --------------------------------------------------------------------- |
| `@timestate/timestate-api` | Public HTTP API (auth, oRPC, MCP) — [Timestate API](timestate-api.md) |

To add another app:

1. Record its purpose, runtime, entry point, and dependencies in a short guide. Link it from the [index](README.md).
2. Create a private `@timestate/<name>` package under `src/apps/<name>`. The workspace glob already includes that location.
3. Extend the shared app config and keep any source alias local to the app. See [TypeScript](typescript.md).
4. Define `dev`, `build`, `check-types`, and `test` scripts. Use [shared environment validation](environment.md) when needed.
5. Run `pnpm install` and follow [verification](verification.md).

### Timestate API (`@timestate/timestate-api`)

Thin **Fastify host**. Domain code stays in `@timestate/module`, `@timestate/feature`, and `@timestate/packages`; the app creates the server and registers plugins/routes. Name files by **role** (`main.ts`, …). Do not prefix symbols with `timestate` or `api` in code — the package name is enough.

| File / folder | Role                                                                  |
| ------------- | --------------------------------------------------------------------- |
| `src/main.ts` | `getApiHostRuntime` → `startServer` — runtime from `feature/api-host` |
| `src/server/` | `createServer` + `listenFastify` — mount oRPC, no domain logic        |
| `src/rpc/`    | `appRouter` only — procedures live in `module/*`                      |

App **root**: short role names (`main.ts`, `index.ts`). **Nested folders**: **`<area>.<role>.ts`** ([Libraries](libraries.md#srcpackages-file-names)) — e.g. `rpc.router.ts`, `server.client.ts`.

See [Timestate API](timestate-api.md).
