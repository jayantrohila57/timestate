# @timestate/feature-object-storage

**One capability:** bucket/object helpers on `@timestate/packages/storage` (`createObjectStorageService`). Modules and apps use this instead of duplicating S3 call patterns. **User-owned private files** → `@timestate/module/private-files`.

**Import:** `@timestate/feature/object-storage` · **Filter:** `@timestate/feature-object-storage`

## Layout (`src/`)

| Folder   | Files                                                       |
| -------- | ----------------------------------------------------------- |
| `core/`  | `object-storage.client.ts`, `object-storage.client.test.ts` |
| `types/` | `object-storage.types.ts`                                   |
| root     | `index.ts`                                                  |

Low-level S3 client → `@timestate/packages/storage`. Naming: [Libraries — features](../../../docs/libraries.md#srcfeature-layout).

## Guides

[Object storage](../../../docs/object-storage.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/feature-object-storage test` · repo root `pnpm verify`
