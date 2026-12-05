# @timestate/packages/rpc

Shared oRPC setup: `TimestateRpcContext`, `publicProcedure`, `authenticatedProcedure`, `rpcBase`, `runEnvelope`, `unauthorizedResponse`. All procedures return [envelope](errors.md) outputs. Routers live in `module/*`.

**Import:** `@timestate/packages/rpc` · **Filter:** `@timestate/packages-rpc`

## Layout (`src/`)

| File                | Role                                                 |
| ------------------- | ---------------------------------------------------- |
| `rpc.types.ts`      | `TimestateRpcContext`, `RpcUser`, `RpcObjectStorage` |
| `rpc.procedures.ts` | Procedure builders + request id middleware           |
| `rpc.envelope.ts`   | `runEnvelope`, `logTimestateResponse`                |
| `rpc.headers.ts`    | `readRpcRequestHeaders` → `context.headers`          |
| `index.ts`          | Re-exports only                                      |

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[oRPC](../../../docs/rpc.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-rpc test` · repo root `pnpm verify`
