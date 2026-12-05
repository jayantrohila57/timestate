# @timestate/packages/rpc

Shared oRPC setup: `TimestateRpcContext`, `publicProcedure`, `protectedProcedure`, `rpcBase`. Routers and business logic live in `module/*`; apps mount `RPCHandler` only.

**Import:** `@timestate/packages/rpc` · **Filter:** `@timestate/packages-rpc`

## Layout (`src/`)

| File                | Role                                                 |
| ------------------- | ---------------------------------------------------- |
| `rpc.types.ts`      | `TimestateRpcContext`, `RpcUser`, `RpcObjectStorage` |
| `rpc.procedures.ts` | Procedure builders + middleware                      |
| `index.ts`          | Re-exports only                                      |

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[oRPC](../../../docs/rpc.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-rpc test` · repo root `pnpm verify`
