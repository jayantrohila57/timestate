# timestate

Offline-first monorepo with pnpm, Turborepo, strict TypeScript, Biome, and Vitest.

Use Node 26+ and run `pnpm install` from the repo root. Run `pnpm verify` for the local quality gate.

Start with the [docs index](docs/README.md) before making changes. The public API app is [Timestate API](docs/timestate-api.md) (`pnpm --filter @timestate/timestate-api dev`).


## Project completion

**MVP: 60% (3/5)** · **Overall: 30% (3/10)** — milestone-based estimate, 2026-12-28.

The [integration status](docs/integration.md) lists three shipped wiring areas (bank RPC/web client; action, permission, audit and event context; MCP) and two deferred areas (domain-owned files and product-triggered queue). The broader offline-first application estimate adds statement import, parsing/normalization, financial analysis, full user flows, and release/operations acceptance as outstanding milestones.

Milestones are equally weighted; this is an evidence-based scope snapshot, not a time estimate or certification of untested functionality.
