# @timestate/module/bank

Planning-example domain: authenticated **`bank.create`** / **`bank.list`** with owner-scoped list for viewers. Phase 2 mounts a fixture test host; production API wiring is phase 9.

**Import:** `@timestate/module/bank` (server) · `@timestate/module-bank/schemas` (browser / Zod only) · **Filter:** `@timestate/module-bank`

Guide: [Bank domain](../../../docs/bank.md) · oRPC layers: [rpc.md](../../../docs/rpc.md#layering-per-feature)

## Layout (`src/`)

```text
bank.actions.ts, bank.constants.ts, bank.events.ts, bank.policy.ts, bank.utils.ts
bank.repository.ts, bank.schemas.ts (browser barrel)
create/ → create.schema.ts … create.route.ts
list/   → list.schema.ts … list.route.ts
bank.router.ts   → createBankRouter({ policy })
bank.test-host.ts
index.ts
```

## After changes

`pnpm --filter @timestate/module-bank test` · repo root `pnpm verify` · schema changes → `packages/db` `db:generate` / `db:migrate`
