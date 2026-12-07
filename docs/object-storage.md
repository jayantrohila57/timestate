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

## Private owned files (product flow)

Timestate stores user files in a **private** bucket. Objects are not public; retrieval goes through authenticated app logic (not anonymous bucket URLs).

| Step       | Behavior                                                                                                                                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upload     | Validate bytes with [`@timestate/packages/files`](files.md) (size, allowlist, magic-byte MIME check). Sanitize the filename, compute SHA-256, write to MinIO, persist ownership metadata (domain DB in phase 9+; in-memory store in the phase-6 harness). |
| Object key | `users/{ownerId}/files/{fileId}/{sanitizedFileName}` — `fileId` is a server-generated UUID; keys are owner-scoped.                                                                                                                                        |
| Read       | Load ownership for `fileId`. If the requester is not the owner, reject with **access denied**. Otherwise `getObjectBody` for the stored key and return bytes + metadata.                                                                                  |
| Delete     | (Phase 9+) Remove object and ownership after authorization; not required for phase-6 wiring.                                                                                                                                                              |

Helpers live in [`@timestate/feature/object-storage`](../src/feature/object-storage):

User-owned uploads live in **`@timestate/module/private-files`** (not the object-storage feature).

- `createPrivateFileService` — validation + ownership checks + `createObjectStorageService` put/get
- `defaultPrivateFileUploadPolicy` — initial allowlist (PNG, JPEG, PDF, plain text; 10 MiB cap)
- `@timestate/module/private-files/wiring` — **phase-6 only** Fastify harness (`registerPrivateFilesWiringHarness`). **Do not** mount on `timestate-api` until core integration (phase 9).

### Phase-6 wiring harness (isolated)

For acceptance tests without the full API:

| Item             | Value                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| Base path        | `/_wiring/phase6/private-files`                                       |
| Fixture identity | HTTP header `x-fixture-user-id` (synthetic owner id)                  |
| Upload           | `POST …/upload` — JSON `{ fileName, mimeType, contentBase64 }`        |
| Download         | `GET …/{fileId}` — JSON metadata + `contentBase64` for the owner only |

Use a dedicated integration bucket (default `timestate-private-files-test`) so tests do not collide with the app default `S3_BUCKET`.

### MinIO integration tests

`pnpm --filter @timestate/module-private-files test` runs `private-files.integration.test.ts` when MinIO is reachable (default `http://localhost:4004`, or `S3_INTEGRATION_ENDPOINT` / `S3_ENDPOINT`). Override bucket with `S3_INTEGRATION_PRIVATE_FILES_BUCKET`. The suite skips automatically when storage is down (CI without MinIO).

Feature agents guide: [src/feature/object-storage/AGENTS.md](../src/feature/object-storage/AGENTS.md). Run [verification](verification.md) after client or feature changes.
