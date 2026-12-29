# @timestate/packages-rate-limit

Shared infrastructure for atomic distributed rate limiting, independent of AI, HTTP, auth, or product domains. No private payloads or plain identities enter Redis; rate keys are scoped and HMAC-hashed.

Import: `@timestate/packages/rate-limit` (direct workspace: `@timestate/packages-rate-limit`). Fixed-window counters have bounded TTL; leased pacing uses atomic admission, release, and cooldown. Callers own policy selection and fallback behavior. Configured but unavailable Redis must not bypass enforcement.

Run `pnpm --filter @timestate/packages-rate-limit test` and the repository verification gate.
