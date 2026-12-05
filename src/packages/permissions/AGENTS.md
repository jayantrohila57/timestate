# @timestate/packages/permissions

Server-only **role → action permission** policy. Permission strings match [Actions](../../../docs/actions.md) IDs.

**Import:** `@timestate/packages/permissions` · **Filter:** `@timestate/packages-permissions`

## Layout (`src/`)

| File                       | Role                                       |
| -------------------------- | ------------------------------------------ |
| `permissions.schema.ts`    | Zod: `roleDefinitionSchema`                |
| `permissions.types.ts`     | `PermissionSubject`, `PermissionPolicy`, … |
| `permissions.policy.ts`    | `defineRole`, `createPermissionPolicy`     |
| `permissions.errors.ts`    | Deny / duplicate / unknown registry errors |
| `permissions.response.ts`  | `forbiddenResponse` (envelope helper)      |
| `permissions.constants.ts` | `PERMISSION_FORBIDDEN_CODE`                |
| `index.ts`                 | Re-exports only                            |

Guide: [Permissions](../../../docs/permissions.md)

## After changes

`pnpm --filter @timestate/packages-permissions test` · repo root `pnpm verify`
