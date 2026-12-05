# Workspace

Timestate is an offline-first pnpm and Turborepo monorepo. [pnpm-workspace.yaml](../pnpm-workspace.yaml) defines package locations and shared dependency versions.

| Path             | Purpose                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/apps/*`     | Runnable applications                                                                                                                                                    |
| `src/packages/*` | Installed integrations (DB, S3, queue, …) plus RPC/error tooling — see [Libraries](libraries.md)                                                                         |
| `src/feature/*`  | Shared non-business capabilities (actions, permissions, events, …)                                                                                                       |
| `src/module/*`   | Business domain logic                                                                                                                                                    |
| `src/infra/*`    | DevOps only — [Compose](../src/infra/compose/), [scripts](../src/infra/scripts/), [data](../src/infra/data/) (local backups/logs); apps do not import `@timestate/infra` |

Add packages directly under these workspace paths. Declare internal dependencies with `workspace:*` and prefer `catalog:` for shared external versions.

| Location              | Import (in code)             | Workspace `name` in `package.json`                  |
| --------------------- | ---------------------------- | --------------------------------------------------- |
| `src/packages/<name>` | `@timestate/packages/<name>` | `@timestate/packages-<name>` (build)                |
| `src/module/<name>`   | `@timestate/module/<name>`   | `@timestate/module-<name>` (build)                  |
| `src/feature/<name>`  | `@timestate/feature/<name>`  | `@timestate/feature-<name>` (build)                 |
| `src/infra/`          | _(no app imports)_           | `@timestate/infra` umbrella unused for runtime code |
| `src/apps/<name>`     | `@timestate/<name>`          | `@timestate/<name>`                                 |

Consumers depend on the matching umbrella (`"@timestate/packages": "workspace:*"`, `"@timestate/module": "workspace:*"`, …). Subpath imports (`@timestate/packages/config`, `@timestate/module/core`, …) are listed in each area’s `package.json` `exports`, and each exported library is also listed under that umbrella’s `dependencies` with `workspace:*` (required for `pnpm deploy` / app Docker images). See [packages](../src/packages/package.json), [module](../src/module/package.json), [feature](../src/feature/package.json), [infra](../src/infra/package.json). npm allows only one `/` in a package name, so each build unit uses a hyphenated workspace name. `pnpm new:package` registers exports and dependencies on the umbrella.

Environment validation is [`@timestate/packages/config`](../src/packages/config) under `packages/`, not `infra/`. See [Environment](environment.md).

Structured logging is [`@timestate/packages/logger`](../src/packages/logger) (Pino). See [Logger](logger.md).

Layering and import rules: [Libraries](libraries.md).

**Packages:** Drizzle/Postgres [`@timestate/packages/db`](database.md), queue [`@timestate/packages/queue`](queue.md), Ollama [`@timestate/packages/ollama`](ollama.md), S3 client [`@timestate/packages/storage`](object-storage.md), oRPC setup [`@timestate/packages/rpc`](rpc.md), envelopes [`@timestate/packages/errors`](errors.md).

**Features:** object helpers [`@timestate/feature/object-storage`](object-storage.md), action registry [Actions](actions.md), permissions, events, audit, realtime (see [Libraries](libraries.md)).

**Modules:** dependency health RPC in [`@timestate/module/health`](health.md). Product AI will use [`feature/ai`](ai.md) when added.

[Docker Compose](../src/infra/compose/docker-compose.yml) is devops config; apps do not import `@timestate/infra`.

Run `pnpm install` after changing the workspace package set or dependency declarations so the lockfile matches before [verification](verification.md).

Shared npm versions live in the `catalog` in [pnpm-workspace.yaml](../pnpm-workspace.yaml). The repo pins **pnpm** via `packageManager` in the root [package.json](../package.json). Install scripts for **esbuild** and **lefthook** are allowed via `allowBuilds` in `pnpm-workspace.yaml` (pnpm 12 defaults to denying other lifecycle scripts).
