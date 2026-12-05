# @timestate/module/system

Platform **business module**: oRPC **`system.ping`** and **`system.health`**. Example layout for nested subdomains (`health/`, `ping/`).

**Import:** `@timestate/module/system` · **Filter:** `@timestate/module-system`

## Layout (`src/`)

Nested folders per subdomain; layered files inside each.

```text
health/
  health.schema.ts … health.route.ts
ping/
  ping.schema.ts … ping.route.ts
system.router.ts
index.ts
```

| Path               | Role                               |
| ------------------ | ---------------------------------- |
| `system.router.ts` | `rpcBase.router({ ping, health })` |
| `health/*`         | Postgres + MinIO RPC health        |
| `ping/*`           | Public smoke procedure             |
| `index.ts`         | Re-exports                         |

Modules compose **features** + **packages** for business logic; this module talks to DB/S3 via RPC context ([packages/db](../../packages/db/AGENTS.md), [packages/storage](../../packages/storage/AGENTS.md)). Layout: [Libraries — modules](../../../docs/libraries.md#srcmodule-layout).

## Guides

[oRPC](../../../docs/rpc.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/module-system test` · repo root `pnpm verify`
