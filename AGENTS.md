# AGENTS.md — timestate

Guidance for humans and AI working in this repo.

## What this is

Offline-first **pnpm + Turborepo** monorepo. **Biome** (lint/format), **strict TypeScript**, **Vitest**. No GitHub/deploy requirement; local **`pnpm verify`** is the quality gate.

## Layout (`src/`)

| Path                | Use                                                         |
| ------------------- | ----------------------------------------------------------- |
| `src/apps/*`        | Runnable applications                                       |
| `src/packages/*`    | Shared config/tooling (e.g. `@timestate/typescript-config`) |
| `src/module/*`      | Domain modules                                              |
| `src/feature/*`     | Feature packages                                            |
| `src/infra/config`  | `@timestate/config` — Zod `loadEnv()`, env schema           |
| `src/infra/compose` | `docker-compose.yml` for local services                     |

Do not add packages outside these workspace globs (`pnpm-workspace.yaml`).

## Commands

- **`pnpm verify`** — Full pipeline (frozen install → check → test → build). **Runs on pre-commit/pre-push.**
- **`pnpm check`** — Biome + typecheck + tests (faster feedback).
- **`pnpm new:package <module|feature|infra> <name>`** — Scaffold a library package.

## Conventions

- **TypeScript:** Extend `@timestate/typescript-config` (`app.json` for apps, `library.json` for libs). Path alias `@/*` → `./src/*` only in each app’s own `tsconfig.json` (no shared `baseUrl`; TS 6+).
- **Env:** Use `loadEnv()` from `@timestate/config`; do not read `process.env` ad hoc in apps. No root `.env` file today — schema defaults apply.
- **Imports:** Biome groups: node → package → `@/**` / `@timestate/**` → relative. Use workspace names `@timestate/<pkg>` across packages.
- **Dependencies:** Prefer **`catalog:`** versions from `pnpm-workspace.yaml`.
- **Formatting:** Biome only; `.vscode` is excluded from Biome checks (vendored schemas live there).

## Before finishing work

Run **`pnpm verify`** (or expect hooks to block commits). Do not use `git commit --no-verify` unless the user explicitly asks.

## Node

Use **Node 22+** (`.nvmrc`, `.node-version`).
