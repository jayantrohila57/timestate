# @timestate/packages/storage

Low-level S3/MinIO client (`createS3Client`, `pingS3`, env Zod). Bucket/object helpers are `@timestate/feature/object-storage`, not here.

**Import:** `@timestate/packages/storage` · **Filter:** `@timestate/packages-storage`

## Layout (`src/`)

| File                | Role                                        |
| ------------------- | ------------------------------------------- |
| `storage.client.ts` | `createS3Client`                            |
| `storage.env.ts`    | `s3ClientConfigSchema`, `s3BucketSchema`, … |
| `storage.types.ts`  | `S3ClientConfig`, `S3Client`                |
| `storage.health.ts` | `pingS3`                                    |
| `index.ts`          | Re-exports only                             |

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[Object storage](../../../docs/object-storage.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-storage test` · repo root `pnpm verify`
