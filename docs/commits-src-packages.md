# `src/packages` commit plan

Commit in dependency order. Include `pnpm-lock.yaml` on commits that add or change workspace package dependencies.

| Part   | Theme                       | Paths                                                                                          |
| ------ | --------------------------- | ---------------------------------------------------------------------------------------------- |
| **P1** | Shared utils + error codes  | `src/packages/utils/**`, `errors/**` (`errors.codes.ts`), umbrella `package.json`, `AGENTS.md` |
| **P2** | DB schemas + migration 0003 | `src/packages/db/**`                                                                           |
| **P3** | RPC + Fastify CORS          | `src/packages/rpc/**`, `fastify/**`                                                            |
| **P4** | MCP Fastify transport       | `src/packages/mcp/**`                                                                          |
| **P5** | Config (API + worker env)   | `src/packages/config/**`                                                                       |
| **P6** | Health helper tweaks        | `db/db.health.ts`, `queue`, `storage`, `ollama` one-liners                                     |

For a single review pass, stage all of `src/packages/` plus `pnpm-workspace.yaml` and `pnpm-lock.yaml` together.
