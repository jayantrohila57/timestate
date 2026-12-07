# @timestate/feature/auth

**Better Auth** wrapper: `createTimestateAuth` (Admin plugin + roles), `resolveRpcUser` → `{ id, roles }`, future SSO/MCP/AI strategies here.

**Import:** `@timestate/feature/auth` · **Filter:** `@timestate/feature-auth`

## Layout (`src/`)

| Folder    | Role                                  |
| --------- | ------------------------------------- |
| `api/`    | oRPC (`auth.rpc.ts`)                  |
| `core/`   | server, session, roles, node handlers |
| `schema/` | env Zod, constants                    |
| `types/`  | shared types                          |

Guide: [Auth](../../../docs/auth.md)

## After changes

`pnpm --filter @timestate/feature-auth test` · repo root `pnpm verify`
