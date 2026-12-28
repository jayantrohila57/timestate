# Actions (central registry)

A single vocabulary of **action IDs** (`verb.resource`) for permissions, audit, logging, analytics, and (later) correlating RPC and worker work. Definitions are **data only** — safe to import in frontend and backend. Authorization policy and execution stay server-side.

**Library:** [`@timestate/feature/actions`](../src/feature/actions/)

## Decisions

| Topic         | Choice                                                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| ID format     | `verb.resource` (e.g. `create.folder`, `list.folder`)                                                                                               |
| Definitions   | Per domain **module** file (e.g. `folder.actions.ts`; uses `defineModuleActions`)                                                                   |
| App catalog   | `createActionRegistry` merges modules                                                                                                               |
| Types         | `ActionId` union inferred from registered definitions                                                                                               |
| Permission    | Same string as action `id`                                                                                                                          |
| RPC           | Explicit `actionId` metadata on procedures (later)                                                                                                  |
| Execution ID  | Unique per action execution (later; separate from action id)                                                                                        |
| Worker        | `actionId` on job context (later)                                                                                                                   |
| Audit         | `audit: boolean` per action                                                                                                                         |
| Domain events | Explicit event names — **not** the same as action IDs ([Events](events.md))                                                                         |
| Persistence   | None — registry is in-memory TypeScript data                                                                                                        |
| MCP           | Optional `mcp: { enabled: true, name?, readOnly?, rpcPath? }` — only these paths become tools via `collectMcpAllowedProcedurePaths` — [MCP](mcp.md) |

## Module definitions

```ts
import { defineModuleActions } from "@timestate/feature/actions";

export const folderActions = defineModuleActions("folder", [
  {
    id: "create.folder",
    name: "Create Folder",
    description: "Create a new folder",
    resource: "folder",
    operation: "create",
    audit: true,
  },
]);
```

`permission` defaults to `id`. `id` must equal `` `${operation}.${resource}` ``.

## Global registry

```ts
import { createActionRegistry } from "@timestate/feature/actions";
import { folderActions } from "@timestate/module/folder";

export const appActionRegistry = createActionRegistry(folderActions);
```

`@timestate/timestate-api` merges module catalogs in `src/actions/actions.catalog.ts` via `createActionRegistry` (see [Timestate API](timestate-api.md)). Add each domain module’s `*.actions.ts` export there as modules ship.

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
