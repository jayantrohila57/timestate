# Changelog

See the [versioning guide](docs/versioning.md) for how to record changes and tag a version.

## Unreleased

## 0.1.0 - 2026-12-05

### Added

- Offline-first pnpm and Turborepo monorepo with Biome, strict TypeScript, Vitest, and `pnpm verify` local CI.
- Workspace layout under `src/{apps,packages,module,feature,infra}`, `@timestate/config` (Zod env), example Web app, and `pnpm new:package` scaffolder.
- Lefthook pre-commit and pre-push hooks, pnpm catalog, Node 22 pin, and editor settings with vendored JSON schemas.
- Project documentation in `docs/`, `AGENTS.md`, and Cursor rules pointing at the docs index.
- Repo semantic versioning: root `version`, `CHANGELOG.md`, `docs/versioning.md`, and `scripts/check-version.mjs` enforced in `pnpm verify`.
