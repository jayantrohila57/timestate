# Object storage (MinIO / private Vercel Blob)

The application uses an injected object-storage service with an explicit provider. Local development keeps S3-compatible MinIO; a cloud runtime may select a separately provisioned private Vercel Blob store. Existing object keys are read exactly as persisted; a change of provider is not an automatic data migration. No public Blob URLs or implicit provider fallback are allowed.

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

| Path                                | Role                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| `src/core/object-storage.client.ts` | Local MinIO/S3 adapter: `createObjectStorageService({ client, bucket })`         |
| `src/core/object-storage.blob.ts`   | Private Vercel Blob adapter: `createVercelBlobObjectStorageService({ storeId })` |
| `src/core/object-storage.body.ts`   | Bounded streaming reads, size/time limits and safe storage errors                |
| `src/types/object-storage.types.ts` | Provider-neutral service and constructor options                                 |

Both implementations expose `ensureBucket`, read-only `ping`, `putObject`, `getObjectBody`, `deleteObject`, `objectExists` and paginated `listObjectKeys`. They accept the same new opaque pathnames; the local adapter still reads older name-bearing keys exactly as stored. A future legacy-data migration must validate and translate keys that are not safe Blob pathnames rather than silently changing existing records. Modules receive this service from the authenticated host context; they do not construct provider clients, resolve secrets, or expose storage URLs.

### Managed private Vercel Blob

The pinned official SDK is `@vercel/blob@3.0.1`, requiring Node 22 or newer; the repository uses Node 26. Connect a **private** store to the API deployment environment. Use its `BLOB_STORE_ID` with the SDK's refreshing Vercel OIDC credentials; do not provision a public store or select local fallback. An explicitly supplied, store-matched read/write token is supported by the adapter for an intentional alternate runtime, never implicitly selected from ambient credentials in OIDC-only mode.

`ensureBucket()` for Blob verifies access to the existing store through a one-item list; it never provisions or changes storage. A successful empty listing establishes access but the private-store configuration must also be verified at provision time. Writes and reads always specify `access: "private"`; returned metadata must match the configured private endpoint and exact requested pathname before it is trusted. Writes use `allowOverwrite: false`, `addRandomSuffix: false` and a stable key. Reads stream through the server only and use origin reads (`useCache: false`); they do not generate signed or public URLs. Existence uses exact metadata lookup; only a genuine not-found response is absent. Deletion checks the exact private object and its ETag before conditional deletion, and is idempotent only for genuinely missing objects. Listing follows cursors and validates returned pathnames and prefixes; a repeated cursor or excess pages fails explicitly instead of returning a misleading partial list. No public fallback or URL-shaped object key is permitted.

The product's staged upload maximum remains 10 MiB; the cloud inline JSON upload/download ceiling is 3 MiB to stay below Vercel's request/response limits, with larger transfers using the chunked upload and authenticated binary download endpoints. The adapter independently caps in-memory bodies at 32 MiB and can take a smaller known-size limit for reads. Oversized or incomplete streams are canceled and rejected. Local MinIO writes are also conditional (`If-None-Match: *`), and its reads/listing respect the same bound/pagination contract. Neither adapter allows overwriting immutable originals.

Official references: [Private Storage](https://vercel.com/docs/vercel-blob/private-storage), [JavaScript SDK Reference](https://vercel.com/docs/vercel-blob/using-blob-sdk).

## Private owned files (product flow)

Timestate stores user files in private object storage. Objects are not public; retrieval goes through authenticated owner-scoped app logic (not anonymous URLs or direct Blob URLs). The provider is selected by the host runtime before request handling.

| Step       | Behavior                                                                                                                                                                                                                                                             |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upload     | Validate bytes with [`@timestate/packages/files`](files.md) (size, allowlist, magic-byte MIME check). Sanitize the filename, compute SHA-256, write to the configured private store, persist ownership metadata in the DB (in-memory store in the isolated harness). |
| Object key | `users/{ownerId}/files/{fileId}/object` — `fileId` is a server-generated UUID; no original document name appears in new storage keys. Legacy MinIO objects keep their exact stored pathname.                                                                         |
| Read       | Load ownership for `fileId`. If the requester is not the owner, reject with **access denied**. Otherwise `getObjectBody` for the stored key, with bounded size and checksum validation, returns bytes + metadata.                                                    |
| Delete     | File deletion is soft-delete; staging cleanup removes only exact owner-authorized temporary keys after database transitions.                                                                                                                                         |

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

### Verification and deployment boundary

Unit tests use the real SDK types but mock all Blob API calls. They verify immutable private writes, metadata/path safety, bounded and canceled streams, absent versus failed lookup, ETag deletion and paginated listings. The private-file service tests owner authorization before storage I/O, old MinIO path compatibility and checksum verification. A separate local MinIO smoke test used a disposable synthetic-only bucket, verified conditional writes/read bounds/existence/list/delete and removed that bucket. No production Blob objects or existing user data were created, migrated or modified by these tests. Perform synthetic production-credential checks only after explicit deployment/provisioning authorization.
