# Actions (central registry)

A single vocabulary of **action IDs** (`verb.resource`) for permissions, audit, logging, analytics, and (later) correlating RPC and worker work. Definitions are **data only** — safe to import in frontend and backend. Authorization policy and execution stay server-side.

**Library:** [`@timestate/packages/actions`](../src/packages/actions/)

## Decisions

| Topic         | Choice                                                                |
| ------------- | --------------------------------------------------------------------- |
| ID format     | `verb.resource` (e.g. `create.bank`, `list.bank`)                     |
| Definitions   | Per business **module** (`defineModuleActions`)                       |
| App catalog   | `createActionRegistry` merges modules                                 |
| Types         | `ActionId` union inferred from registered definitions                 |
| Permission    | Same string as action `id`                                            |
| RPC           | Explicit `actionId` metadata on procedures (later)                    |
| Execution ID  | Unique per business execution (later; separate from action id)        |
| Worker        | `actionId` on job context (later)                                     |
| Audit         | `audit: boolean` per action                                           |
| Domain events | Explicit event names — **not** the same as action IDs (later package) |
| Persistence   | None — registry is in-memory TypeScript data                          |

## Module definitions

```ts
import { defineModuleActions } from "@timestate/packages/actions";

export const bankActions = defineModuleActions("bank", [
  {
    id: "create.bank",
    name: "Create Bank",
    description: "Create a new bank record",
    resource: "bank",
    operation: "create",
    audit: true,
  },
]);
```

`permission` defaults to `id`. `id` must equal `` `${operation}.${resource}` ``.

## Global registry

```ts
import { createActionRegistry } from "@timestate/packages/actions";
import { bankActions } from "@timestate/module/bank/bank.actions"; // future

export const appActionRegistry = createActionRegistry(bankActions);
```

Duplicate IDs across modules throw `DuplicateActionError` at build/startup time.

## What to register

User-meaningful or security-meaningful operations (CRUD, upload, cancel job). Skip infra pings, validation, and internal helpers.

## Build order (after this package)

1. **Actions** (this)
2. [Permissions](permissions.md)
3. Events
4. Audit
5. [Realtime](realtime.md)

## Related

- [Errors](errors.md) — RPC envelopes (separate from action IDs)
- [oRPC](rpc.md) — procedure paths vs action IDs
- [Libraries](libraries.md) — where modules define actions
