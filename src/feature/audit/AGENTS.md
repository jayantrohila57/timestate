# @timestate/feature/audit

Auditable action log recorder + stores (Drizzle + in-memory).

**Import:** `@timestate/feature/audit` · **Filter:** `@timestate/feature-audit`

## Layout (`src/`)

| Folder      | Role                    |
| ----------- | ----------------------- |
| `adapters/` | Drizzle + memory stores |
| `core/`     | `createAuditRecorder`   |
| `schema/`   | Zod input               |
| `types/`    | shared types            |

Guide: [Audit](../../../docs/audit.md)

## After changes

`pnpm --filter @timestate/feature-audit test` · repo root `pnpm verify`
