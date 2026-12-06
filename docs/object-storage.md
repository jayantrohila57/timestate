# Object storage (S3 / MinIO)

Low-level S3 client setup lives in [`@timestate/packages/storage`](../src/packages/storage). App-facing helpers (put/get, bucket ensure) live in [`@timestate/feature/object-storage`](../src/feature/object-storage).

## Local MinIO

| Context              | `S3_ENDPOINT` example         |
| -------------------- | ----------------------------- |
| App on host          | `http://localhost:4004`       |
| App in Compose stack | `http://timestate-minio:9000` |

Use the same root user/password as compose `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` (defaults `timestate` / `localdev`). See [Local services](local-services.md).

Typical app variables (Zod in the app, schemas re-exported from the storage package):

| Variable               | Role                          |
| ---------------------- | ----------------------------- |
| `S3_ENDPOINT`          | S3 API base URL               |
| `S3_ACCESS_KEY_ID`     | Access key                    |
| `S3_SECRET_ACCESS_KEY` | Secret key                    |
| `S3_BUCKET`            | Default bucket name           |
| `S3_REGION`            | Optional, default `us-east-1` |

## Package layout (`packages/storage`)

| Path                    | Role                                               |
| ----------------------- | -------------------------------------------------- |
| `src/storage.env.ts`    | `s3ClientConfigSchema`, `s3BucketSchema` (Zod)     |
| `src/storage.client.ts` | `createS3Client` → AWS SDK `S3Client` (path-style) |
| `src/storage.health.ts` | `pingS3(client)` via `ListBuckets`                 |

## Feature library (`feature/object-storage`)

| Path                           | Role                         |
| ------------------------------ | ---------------------------- |
| `src/object-storage.client.ts` | `createObjectStorageService` |
| `src/object-storage.types.ts`  | Options + service types      |

`createObjectStorageService({ client, bucket })` returns:

- `ensureBucket()` — create bucket if missing
- `putObject`, `getObjectBody`, `deleteObject`, `objectExists`, `listObjectKeys`

A **host app** loads `S3_*` from its env schema, may call `ensureBucket` on startup, and can include `pingS3` on a health route — see [Apps](apps.md).

Feature agents guide: [src/feature/object-storage/AGENTS.md](../src/feature/object-storage/AGENTS.md). Run [verification](verification.md) after client or feature changes.
