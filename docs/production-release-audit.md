# Production readiness audit — 29 December 2026

## Decision

Local code and build gates passed. Public deployment is **on hold**, not a certification of production security. The current Gateway entitlement rejects privacy-restricted inference. No production financial records were uploaded or migrated, and no payment or plan upgrade was made.

## Evidence

| Area                       | Result                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full regression            | 150/150 check tasks, 92/92 test tasks, 59/59 build tasks; two startup CSP hashes verified. Some environment-dependent tests skip on the normal gate.                                                                                                                                                                                                    |
| Local database integration | 9/9 targeted tests pass using real local PostgreSQL, including owner isolation, role denial, protected folders and audit/event behavior. Updated stale expectations for the existing Uncategorized root. Six disposable audit-test accounts and their test-only folders were removed after verifying zero attached files.                               |
| Authentication             | OAuth/passwordless existing development checks retained. Production database rate limiting verified across two independent auth instances: 200, 200, 200, 429; three synthetic fake-mail deliveries; no Resend email sent.                                                                                                                              |
| Dependency audit           | 3 moderate advisories initially; all remediated with scoped transitive overrides. Final production audit: zero known advisories at every severity.                                                                                                                                                                                                      |
| Static analysis            | Semgrep JS, TS and OWASP rules: two reports, zero scanner errors. CORS report manually reviewed: exact origin allowlist and explicit 403 mutation checks, no foreign-origin credential reflection; regression tests passed. Local backup container runs as root; it is not part of the Vercel deployment and remains a local hardening task.            |
| Secrets and personal data  | Four ignored/untracked mode-0600 env files; 18 known secret values checked over reachable Git history (zero matches), 121 browser assets checked (zero matches). Only documented synthetic regression fixtures are tracked; no real mock-corpus files or env secrets appear in the deployment dry-run manifest.                                         |
| HTTP security              | No-store API responses, strict mutation-origin guard, HTTPS same-origin and TLS DB config validation, raw error/log suppression, Web-only CSP and browser security headers.                                                                                                                                                                             |
| Cloud configuration        | Existing Timestate project linked; production-only server variables synced, secret values not logged; direct free-tier Gemini key not synced. Private Blob OIDC configuration already present. Vercel CLI dry-run completed without uploading/deploying and excluded actual local data, secrets, logs and generated builds.                             |
| Privacy notice             | Public /en-IN/privacy page and existing Legal & Support dialog render a notice matching implemented data handling; browser checked. Legal/contact/retention review is still outstanding.                                                                                                                                                                |
| AI privacy                 | Gateway requests for production text, OCR and embeddings require zero data retention plus no prompt training; no unsafe retry. Synthetic live request blocked HTTP 403; account UI confirms controls require paid credits, Token Pass or eligible paid plan. Current free credit $4.99, minimum one-time top-up $10, auto-reload off. No purchase made. |

## Release blockers

1. Resolve Gateway privacy eligibility and verify the selected model routes with synthetic text, OCR and embedding requests. Do not downgrade the privacy policy.
2. Apply additive migrations 0020–0022 to the separate Neon development and production branches; no data copying.
3. Complete legal/retention review, verified privacy contact, and Google brand verification. Account deletion currently records requests; permanent erasure and full document export are not implemented.
4. Stage a protected Vercel production build without alias assignment, check service packaging and routing, verify authentication, private Blob, queue delivery, Neon, Gateway, and download/owner denial with synthetic files only. Public domain assignment follows successful review.
5. Establish production monitoring/incident and recovery procedures, review account-level MFA, and verify spend caps before opening public registration.

Vercel's [ZDR documentation](https://vercel.com/docs/ai-gateway/security-and-compliance/zdr) and Google's [brand verification guidance](https://developers.google.com/identity/verification/authentication-verification) inform the remaining provider checks.

## Follow-up: synthetic QA on the free tier

The owner chose to remain on Hobby and explicitly authorized ordinary Gateway processing of fictional mock data. Version 0.41.0-alpha.16 adds a server-side exact SHA-256 allowlist for the 460 original fictional fixtures, excluding all 35 public-source entries. Modified, unknown and real inputs still require production privacy-restricted routing; arbitrary search/chat never use the exception. Live synthetic workbook extraction returned three chunks; standard Gateway structured classification and 768-dimensional embedding both passed. The flag is production-only configuration and can be disabled before real data testing. No credit purchase or plan change.

## Alpha release verification (29 December 2026)

Both isolated Neon branches now have 23 migrations, 35 tables and pgvector 0.8.7. Production contained zero accounts, files, RAG documents or import jobs before hosted testing. A verified-account allowlist restricts the fictional-data alpha, and a real local synthetic magic-link test confirmed unapproved addresses receive no email and the approved account gets a verified session. The public notice explicitly describes alpha-only use and current retention/deletion limits. Resend’s dedicated free privacy inbox uses the provider-generated receiving address, verified by a successful synthetic delivery; no paid plan or unrelated domain deletion was needed.

The protected alpha.20 build is READY and the Web privacy route renders in Chrome. The staged API route times out; actual authentication, private Blob, queues, embedding and domain promotion remain blocked pending hosted runtime diagnosis. Do not confuse build readiness with release readiness.
