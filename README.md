# timestate

Offline-first infrastructure foundation built as a pnpm/Turborepo monorepo with strict TypeScript, Biome and Vitest. Shared authentication, authorization, private storage, uploads, notifications, audit, statistics, API contracts and MCP serve independent modules.

Use Node 26+ and run `pnpm install` from the repo root. Run `pnpm verify` for the local quality gate.

Start with the [docs index](docs/README.md) before making changes. Run the [Timestate API](docs/timestate-api.md) with `pnpm --filter @timestate/timestate-api dev`.

## Infrastructure status

See [Integration](docs/integration.md) and [Infrastructure capabilities](docs/infrastructure-capabilities.md) for verified surfaces, constraints and follow-up work. Verification covers 67 REST operations and 62 MCP tools, with scoped local OAuth. These checks are not a claim of production readiness or a completion percentage for an unspecified application.
