# @timestate/feature/object-storage

**One capability:** bucket/object helpers on `@timestate/packages/storage` (`createObjectStorageService`). Modules and apps use this instead of duplicating S3 call patterns.

**Import:** `@timestate/feature/object-storage` · **Filter:** `@timestate/feature-object-storage`

## Layout (`src/`)

Flat `src/` — **`<feature>.<role>.ts`**, same roles as [packages](../../packages/storage/AGENTS.md).

| File                            | Role                                                           |
| ------------------------------- | -------------------------------------------------------------- |
| `object-storage.client.ts`      | `createObjectStorageService`                                   |
| `object-storage.types.ts`       | `CreateObjectStorageServiceOptions`, `ObjectStorageService`, … |
| `object-storage.client.test.ts` | Unit tests (mocked S3)                                         |
| `index.ts`                      | Re-exports public API                                          |

Low-level S3 client → `@timestate/packages/storage`. Naming: [Libraries — features](../../../docs/libraries.md#srcfeature-file-names).

## Guides

[Object storage](../../../docs/object-storage.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/feature-object-storage test` · repo root `pnpm verify`
