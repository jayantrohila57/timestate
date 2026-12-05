# Workspace

Timestate is an offline-first pnpm and Turborepo monorepo. [pnpm-workspace.yaml](../pnpm-workspace.yaml) defines package locations and shared dependency versions.

| Path             | Purpose                                     |
| ---------------- | ------------------------------------------- |
| `src/apps/*`     | Runnable applications                       |
| `src/packages/*` | Shared tooling and configuration            |
| `src/module/*`   | Domain logic                                |
| `src/feature/*`  | Feature packages                            |
| `src/infra/*`    | Infrastructure libraries and local services |

Add packages directly under these workspace paths. Name workspace packages `@timestate/<name>`. Declare internal dependencies with `workspace:*` and prefer `catalog:` for shared external versions.

If introduced, database clients and migrations belong in `src/infra/db`, and shared logging and metrics belong in `src/infra/observability`.

Run `pnpm install` after changing the workspace package set or dependency declarations so the lockfile matches before [verification](verification.md).
