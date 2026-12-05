# Workspace

Timestate is an offline-first pnpm and Turborepo monorepo. [pnpm-workspace.yaml](../pnpm-workspace.yaml) defines package locations and shared dependency versions.

| Path             | Purpose                                                          |
| ---------------- | ---------------------------------------------------------------- |
| `src/apps/*`     | Runnable applications                                            |
| `src/packages/*` | Shared tooling (TypeScript configs, env schema, …)               |
| `src/module/*`   | Domain logic                                                     |
| `src/feature/*`  | Feature packages                                                 |
| `src/infra/*`    | Local services (Compose) and infra libraries (e.g. future `db/`) |

Add packages directly under these workspace paths. Name workspace packages `@timestate/<name>`. Declare internal dependencies with `workspace:*` and prefer `catalog:` for shared external versions.

Environment validation is [`@timestate/config`](../src/packages/config) under `packages/`, not `infra/`. See [Environment](environment.md).

Structured logging is [`@timestate/logger`](../src/packages/logger) (Pino). See [Logger](logger.md).

If introduced, database clients and migrations belong in `src/infra/db`, and metrics belong in `src/infra/observability`. [Docker Compose](../src/infra/compose/docker-compose.yml) lives under `src/infra/compose/`.

Run `pnpm install` after changing the workspace package set or dependency declarations so the lockfile matches before [verification](verification.md).
