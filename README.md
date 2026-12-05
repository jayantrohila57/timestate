# timestate

Offline-first Turborepo monorepo with Biome, strict TypeScript, Vitest, and local CI (no cloud deploy required).

## Structure

```
src/apps/web                   — example app
src/packages/typescript-config — shared TS configs
src/module/                    — domain modules (packages)
src/feature/                   — feature packages
src/infra/config               — env validation (Zod) and shared infra utilities
```

### Infra layout (convention)

| Path under `src/infra/`   | Purpose                                 |
| ------------------------- | --------------------------------------- |
| `config/`                 | Environment schema, shared app settings |
| `db/` (future)            | Database client, migrations             |
| `observability/` (future) | Logging, metrics                        |
| `compose/`                | Docker Compose for local services       |

```bash
docker compose -f src/infra/compose/docker-compose.yml up -d
```

## Environment

Use `loadEnv()` from `@timestate/config` instead of reading `process.env` directly. Variables use schema defaults unless you set them in the shell or add file-based loading later.

Turbo `globalEnv` includes `NODE_ENV` and `LOG_LEVEL` so task cache keys stay correct.

## Commands

| Script                           | Description                                               |
| -------------------------------- | --------------------------------------------------------- |
| `pnpm dev`                       | Run `dev` in workspace packages                           |
| `pnpm build`                     | Build all packages                                        |
| `pnpm test`                      | Run tests (Vitest via Turbo)                              |
| `pnpm check`                     | Biome + typecheck + tests                                 |
| `pnpm check:fix`                 | Biome with auto-fix                                       |
| `pnpm verify`                    | Local offline CI (`install` → `check` → `test` → `build`) |
| `pnpm new:package <kind> <name>` | Scaffold `module`, `feature`, or `infra` package          |

Use **Node 22+** (see `.nvmrc` / `.node-version`).

## New package

```bash
pnpm new:package module core
pnpm install
pnpm check
```

Packages extend `@timestate/typescript-config/library.json`, ship `build` / `check-types` / `test`, and use the pnpm **catalog** for shared dependency versions.

## TypeScript

- `base.json` — defaults
- `strict.json` — extra strict flags
- `app.json` — apps (strict)
- `library.json` — libraries under `module/`, `feature/`, `infra/`

Apps set path aliases locally, e.g. `"@/*": ["./src/*"]` in their `tsconfig.json`.

## Git hooks (offline)

[Lefthook](https://github.com/evilmartians/lefthook): **pre-commit** and **pre-push** both run `pnpm verify` (install → check → test → build). Commits are blocked if anything fails. Installed via `pnpm prepare` on install.

## Editor

`.vscode/` — Biome format/sort on save, vendored JSON schemas (no schema download required).

## When you add GitHub later

Add a workflow that runs `pnpm verify`, enable branch protection, and optional Renovate/Dependabot. No cloud steps are required for day-to-day offline work.

## AI / agent context

See **`AGENTS.md`** and **`.cursor/rules/`** for layout, commands, and conventions Cursor and other agents should follow.

## Tooling

- **pnpm workspaces** + **catalog** — `src/apps/*`, `src/packages/*`, `src/module/*`, `src/feature/*`, `src/infra/*`
- **Turborepo** — `turbo.json`
- **Biome** — root `biome.json`
