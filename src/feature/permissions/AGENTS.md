# @timestate/feature/permissions

Role-based **permission policy** (`createPermissionPolicy`, `defineRole`).

**Import:** `@timestate/feature/permissions` · **Filter:** `@timestate/feature-permissions`

## Layout (`src/`)

| Folder    | Role                                |
| --------- | ----------------------------------- |
| `core/`   | policy, errors, constants, response |
| `schema/` | role Zod                            |
| `types/`  | shared types                        |

Guide: [Permissions](../../../docs/permissions.md)

## After changes

`pnpm --filter @timestate/feature-permissions test` · repo root `pnpm verify`
