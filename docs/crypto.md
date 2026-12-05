# Crypto (`@timestate/packages/crypto`)

Hashing, HMAC, checksums, secure random tokens, and timing-safe comparison for file integrity and signed payloads. **Password hashing** stays in [Auth](auth.md) (Better Auth).

## Decisions

| Topic                | Choice                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------- |
| Layer                | **`packages/crypto`** — integrations; apps/features import the public API only         |
| Hashing / HMAC       | [`@noble/hashes`](https://github.com/paulmillr/noble-hashes) (audited; browser + Node) |
| Secure random        | Node `node:crypto` (`randomBytes`) / Web Crypto where used                             |
| Timing-safe compare  | Node `timingSafeEqual` on equal-length byte buffers                                    |
| Encryption           | **`@noble/ciphers`** later — not in v1                                                 |
| Large-file streaming | Incremental `createSha256()` today; **hash-wasm** optional later for workers           |
| Duplicates           | `sha256Hex` / `sha256Base64` on file bytes → content-addressable keys                  |

## Capabilities

| API                                               | Use                                         |
| ------------------------------------------------- | ------------------------------------------- |
| `sha256`, `sha256Hex`, `sha256Base64`             | Fingerprints, duplicate detection           |
| `createSha256()`                                  | Incremental upload / large file checksum    |
| `verifySha256Hex`                                 | Integrity after upload                      |
| `hmacSha256`, `hmacSha256Hex`, `verifyHmacSha256` | Signed webhooks, internal payloads          |
| `generateSecureToken`, `generateSecureHex`        | Opaque IDs, download tokens                 |
| `secureCompare`                                   | Compare secrets / MACs without timing leaks |

## Import

```ts
import {
  sha256Hex,
  createSha256,
  verifySha256Hex,
  hmacSha256Hex,
  verifyHmacSha256,
  generateSecureToken,
  secureCompare,
} from "@timestate/packages/crypto";
```

Workspace filter: `@timestate/packages-crypto`.

## Example: upload checksum

```ts
const hasher = createSha256();
for await (const chunk of readable) {
  hasher.update(chunk);
}
const digest = hasher.digestHex();
if (!verifySha256Hex(fileBytes, digest)) {
  return failed("Checksum mismatch", { code: "VALIDATION_ERROR" });
}
```

## Example: HMAC payload

```ts
const signature = hmacSha256Hex(secretKey, utf8ToBytes(JSON.stringify(body)));
if (!verifyHmacSha256(secretKey, utf8ToBytes(JSON.stringify(body)), signature)) {
  return failed("Invalid signature", { code: "UNAUTHORIZED" });
}
```

## Related

- [Libraries](libraries.md) — package layer
- [Object storage](object-storage.md) — uploads (checksum at feature/module boundary)
- [Errors](errors.md) — envelope failures, not throws
