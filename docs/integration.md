# App integration (completed)

Core wiring is documented in the permanent guides — start with [Timestate API](timestate-api.md) and [Web app](web-app.md).

| Area                                                       | Status                                                                                                                                                      |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bank domain on `/api/rpc` + web RPC client                 | Shipped — [Bank domain](bank.md)                                                                                                                            |
| Action registry, permissions, audit, events on RPC context | Shipped — [Actions](actions.md), [Audit](audit.md), [Events](events.md)                                                                                     |
| MCP on `/api/mcp` (bank list + health whoami)              | Shipped — [MCP](mcp.md)                                                                                                                                     |
| Private files → domain ownership                           | **Deferred** — phase 6 isolated endpoint remains; mount a production ownership model when a domain owns file metadata ([Object storage](object-storage.md)) |
| Queue probe from product API                               | **Deferred** — worker + pg-boss verified via `@timestate/feature/queue-jobs`; enqueue from a domain trigger is a follow-up ([Queue](queue.md))              |

Verification: repo root `pnpm verify`; Postgres integration `pnpm --filter @timestate/timestate-api exec vitest run src/wiring/wiring.phase9.integration.test.ts`; Compose smoke `src/infra/scripts/compose-smoke-i18n-deploy.sh` when stacks are up.
