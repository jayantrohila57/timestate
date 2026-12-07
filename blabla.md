# Architecture debt checklist (from original notes)

> **Archived.** Conventions now live in `docs/libraries.md`, `docs/integration.md`, and `.cursor/rules/timestate-*.mdc`. Do not extend this file — update the docs index instead.

## Constants

- [x] Shared non-business constants live in `packages/*` (`ERROR_CODES` in `packages/errors`, per-package `*.constants.ts`; no separate `packages/constants` workspace).
- [x] **Modules:** each business module has `*.constants.ts` (`bank`, `health`, `mcp/fixture`, `wiring-fixture`) — RPC procedure ids, validation keys, domain roles (`BANK_FIXTURE_PATH` included).
- [x] Apps import business constants only from modules (no duplicate catalogs in `apps/*`).

## Utils

- [x] Shared non-business utils in `packages/utils` (one file per concern); no business logic there.
- [x] **Modules:** each business module has `*.utils.ts` for domain-only helpers (`bank.utils.ts`, `health.utils.ts`, `mcp-fixture.utils.ts`).

## DB schema

- [x] `packages/db`: per-table / per-domain Drizzle files (`db.*.schema.ts` + barrel; `drizzle.config.ts` lists each file).

## MCP

- [x] **Modules:** `module/mcp` umbrella with `fixture/` submodule workspace; documented submodule pattern in `module/mcp/AGENTS.md`.
- [x] **Modules:** MCP fixture split into procedure folders (`schema` / `service` / `route` per procedure); root `actions`, `constants`, `policy`, `router`, `utils`.

## Module file split (bank & peers)

- [x] **Modules:** `bank` — `constants`, `utils`, `schemas` barrel, `actions`, `events`, `policy` each in dedicated files; create/list procedures under subfolders.
- [x] **Modules:** `health` — `health.constants.ts` + `health.utils.ts`; components keep procedure subfolders.

## Features & apps

- [x] **Features:** consistent role subfolders (`api/`, `core/`, `schema/`, `types/`, `adapters/`, `probe/`) — all `src/feature/*` migrated; `docs/libraries.md` + feature `AGENTS.md` updated.
- [x] **Features:** user-owned private files moved out of `feature/object-storage` → `@timestate/module/private-files` (generic S3 helpers stay in feature).
- [x] **Apps:** no `defineModuleActions` / domain event catalogs in `timestate-api` or `web` (wiring fixture events in `module/wiring-fixture`).
- [x] **Apps:** web + `timestate-api` compose modules/features — bank schemas/constants from `@timestate/module-bank`; web `lib` stays client glue only.

## Quality

- [x] All TypeScript errors fixed workspace-wide (`pnpm turbo check-types` — 38 packages).
- [x] **Modules:** unit tests added/updated; `pnpm --filter '@timestate/module-*' check-types` and `test` pass for touched packages.
- [x] Repo-wide `pnpm verify` green (biome + turbo check-types/test/build — last run: **==> CI passed**).

## Rule of thumb

Business logic and contracts live under `src/module/*`; apps and features import them. Feature code is only what multiple apps can reuse without domain rules.
