# @timestate/feature-object-storage

**One capability:** provider-neutral object storage. Local MinIO uses `createObjectStorageService`; managed private Blob uses `createVercelBlobObjectStorageService`. Modules use the injected service instead of duplicating provider calls or secrets. **User-owned private files** → `@timestate/module/private-files`.

**Import:** `@timestate/feature/object-storage` · **Filter:** `@timestate/feature-object-storage`

## Layout (`src/`)

| Folder   | Files                                                                                         |
| -------- | --------------------------------------------------------------------------------------------- |
| `core/`  | `object-storage.client.ts`, `object-storage.blob.ts`, `object-storage.body.ts`, adapter tests |
| `types/` | `object-storage.types.ts`                                                                     |
| root     | `index.ts`                                                                                    |

Low-level S3 client → `@timestate/packages/storage`. Naming: [Libraries — features](../../../docs/libraries.md#srcfeature-layout).

## Guides

[Object storage](../../../docs/object-storage.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/feature-object-storage test` · repo root `pnpm verify`
