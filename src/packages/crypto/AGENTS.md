# @timestate/packages/crypto

Hashing (SHA-256), HMAC, checksum verify, secure tokens, timing-safe compare. Implementation detail: `@noble/hashes`; consumers import only this package.

**Import:** `@timestate/packages/crypto` · **Filter:** `@timestate/packages-crypto`

## Layout (`src/`)

| File                | Role                                                                 |
| ------------------- | -------------------------------------------------------------------- |
| `crypto.hash.ts`    | SHA-256 + incremental hasher                                         |
| `crypto.hmac.ts`    | HMAC-SHA256 sign / verify                                            |
| `crypto.random.ts`  | `generateSecureToken`, `generateSecureHex`                           |
| `crypto.compare.ts` | `secureCompare`                                                      |
| `crypto.bytes.ts`   | `utf8ToBytes`, encoding helpers (re-export noble utils where useful) |
| `index.ts`          | Public API                                                           |

Encryption: add `crypto.cipher.ts` when `@noble/ciphers` lands — see [Crypto](../../../docs/crypto.md).

## Guides

[Crypto](../../../docs/crypto.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-crypto test` · repo root `pnpm verify`
