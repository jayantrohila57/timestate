# timestate

Turborepo monorepo with [Biome](https://biomejs.dev/) for linting and formatting.

## Structure

```
src/apps/web                   — example app
src/packages/typescript-config — shared TS configs
src/module/                    — domain / shared modules (packages)
src/feature/                   — feature packages
src/infra/                     — infrastructure packages (db, queues, config, …)
```

## Commands

From the repository root:

| Script           | Description                               |
| ---------------- | ----------------------------------------- |
| `pnpm dev`       | Run `dev` in all packages (via Turborepo) |
| `pnpm build`     | Build all packages                        |
| `pnpm lint`      | Biome check on the whole repo             |
| `pnpm check`     | Biome check on the whole repo             |
| `pnpm check:fix` | Biome check with auto-fix                 |
| `pnpm format`    | Format with Biome                         |

## TypeScript

Shared configs in `@timestate/typescript-config`:

- `base.json` — standard compiler defaults
- `strict.json` — extra strictness (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, …)
- `app.json` — strict app preset (extend in apps and packages)

Each app defines `paths` in its own `tsconfig.json` (paths are relative to that file, e.g. `"@/*": ["./src/*"]`). Builds rewrite aliases with `tsc-alias`; `pnpm dev` uses `tsx` so `@/` resolves at runtime.

## Biome

Strict linting at the repo root (`biome.json`): `project` + `types` domains, `noExplicitAny` / unused import errors, and import groups that treat `@/**` and `@timestate/**` as aliases.

Root `pnpm check` runs Biome and `turbo run check-types`.

## Tooling

- **pnpm workspaces** — `src/apps/*`, `src/packages/*`, `src/module/*`, `src/feature/*`, `src/infra/*`
- **Turborepo** — task orchestration and caching (`turbo.json`)
- **Biome** — formatter and linter (`biome.json` at root)
