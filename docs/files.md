# Files (`@timestate/packages/files`)

Generic file utilities: detection, MIME, names, sizes, validation, byte conversion. **No** upload/download, storage, DB, or document parsing.

## Decisions

| Topic            | Choice                                                                  |
| ---------------- | ----------------------------------------------------------------------- |
| Layer            | **`packages/files`** — any app/feature may import; no MinIO/S3 here     |
| Detection        | [`file-type`](https://github.com/sindresorhus/file-type) (magic bytes)  |
| MIME / extension | [`mime-types`](https://github.com/jshttp/mime-types)                    |
| Names            | [`sanitize-filename`](https://github.com/Paroon-Soft/sanitize-filename) |
| Size display     | [`pretty-bytes`](https://github.com/sindresorhus/pretty-bytes)          |
| Validation       | Zod schemas + policy helpers                                            |
| Streams          | **Subpaths** — Node vs browser (no `node:stream` in default export)     |

## Imports

```ts
// Universal (Node, browser, worker)
import {
  detectFileType,
  sanitizeFileName,
  formatFileSize,
  toUint8Array,
  validateUploadedFile,
} from "@timestate/packages/files";

// Node readable streams (worker, current web)
import { readStreamChunks } from "@timestate/packages/files/node";

// Browser Blob (Next.js client)
import { readBlobChunks } from "@timestate/packages/files/browser";
```

Filter: `@timestate/packages-files`.

## Validation flow (private uploads)

Used by `createPrivateFileService` in [`@timestate/module/private-files`](../src/module/private-files) before any object is written to MinIO:

1. `toUint8Array` / first chunk from stream
2. `detectFileType` + declared MIME from client
3. `hasMimeMismatch` → reject if spoofed
4. `validateUploadedFile` — size + allowlist (`defaultPrivateFileUploadPolicy` until product tightens types per domain)

On success the feature layer sanitizes the filename, hashes bytes with SHA-256, and stores under an owner-scoped key — see [Object storage — private owned files](object-storage.md#private-owned-files-product-flow).

Checksums: use [@timestate/packages/crypto](crypto.md).

## Related

- [Object storage](object-storage.md) — private upload/download wiring and phase-6 harness
- [Libraries](libraries.md)

## Private storage entitlement

The current default entitlement is 2,000,000,000 bytes per owner (decimal 2 GB). The shared `resolveUserEntitlements(ownerId)` policy in packages-db supplies this default and is the future subscription limit resolver. Quota accounting includes all persisted private file records, including soft-deleted files whose objects remain, and outstanding initiated/uploading reservations. Terminal staging chunks count only while their known object keys still exist; active staged bytes are already covered by their reservation. Untracked storage artifacts from a failed distributed commit require reconciliation; they are not represented as owned file records.

Inline uploads, individual resumable initiation, and whole import-batch reservation check the same owner advisory transaction before any new object or reservation is created. Finalization converts an existing reservation to an owned file atomically. Existing idempotent requests do not reserve again; users over limit retain their existing data.

The authenticated `library.fileStorageQuota` procedure returns `limitBytes`, `usedBytes`, `reservedBytes`, and `remainingBytes`, plus `segments` with canonical category IDs, byte counts and item counts. Categories reflect explicit owner file assignment (unassigned/unknown = uncategorized); deleted files belong only to Trash. Staging counts distinct retained terminal uploads and reserved counts outstanding uploads. Segment bytes sum exactly to used plus reserved. Quota errors use `STORAGE_QUOTA_EXCEEDED`. No new uploads are accepted if quota cannot be determined safely.

The file-list query accepts optional `sortBy=type|size|uploaded`. Type sorts normalized file kinds ascending, size sorts bytes descending, and upload date sorts newest first (the unchanged default). All options use newest-first secondary order and ID tie-breaker before pagination.

The quota also returns `typeSegments`: normalized validated file kinds (e.g. PDF or CSV), even when a file has no assigned financial category; unrecognized legacy extensions are unknown. Trash, retained staging and reserved are separate in both views. Both are alternate views of the same bytes, not additive.
