# @timestate/module/private-files

User-owned private file upload/read (phase-6 wiring domain). Uses `@timestate/feature/object-storage` for S3 put/get — not a generic storage feature.

**Import:** `@timestate/module/private-files` · **Filter:** `@timestate/module-private-files` · **Wiring subpath:** `@timestate/module/private-files/wiring`

## Layout (`src/`)

| Folder   | Role                                                       |
| -------- | ---------------------------------------------------------- |
| `core/`  | `createPrivateFileService`, in-memory store, upload policy |
| `api/`   | Fastify harness (`registerPrivateFilesWiringHarness`)      |
| `types/` | Shared types                                               |

## After changes

`pnpm --filter @timestate/module-private-files test` · repo root `pnpm verify`
