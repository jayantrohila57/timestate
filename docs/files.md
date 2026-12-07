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
