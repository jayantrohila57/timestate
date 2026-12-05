# @timestate/packages/files

Generic file helpers (detect, MIME, sanitize, validate, convert). No storage/DB.

**Import:** `@timestate/packages/files` · **Filter:** `@timestate/packages-files`

| Subpath     | Use                                |
| ----------- | ---------------------------------- |
| `.`         | Universal APIs                     |
| `./node`    | `readStreamChunks` (`node:stream`) |
| `./browser` | `readBlobChunks` (`Blob`)          |

Guide: [Files](../../../docs/files.md)

## After changes

`pnpm --filter @timestate/packages-files test` · repo root `pnpm verify`
