# Timestate cloud readiness

## Prepared and verified (29 December 2026)

| Resource                       | Status                                                                                                                                                                                                                                        |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel project / custom domain | `timestate.in` and `www.timestate.in` DNS verified; www redirects to apex. Project has not been deployed.                                                                                                                                     |
| Neon                           | Dedicated Singapore Free project, PostgreSQL 18.7. Isolated development and production branches; distinct roles/credentials; 20/20 identical migrations, 33 tables, 306 columns, vector 0.8.7. Both branches have zero application data rows. |
| Auth                           | Google and GitHub development/production OAuth apps created, Chrome development login verified for each. Google production app must be published only after domain and public privacy-policy verification.                                    |
| Resend                         | `auth.timestate.in` DNS verified, sending-only domain-restricted key, incoming mail disabled and tracking not enabled. Real email delivery is reserved for deployment.                                                                        |
| Cloud AI                       | Gateway primary. Separate direct Gemini free-tier key passed synthetic inference tests; production Gemini is policy-blocked until data-safe paid terms are approved. Ollama is development-only.                                              |
| Private Blob                   | `timestate-private-production`, Singapore, empty, connected only to Timestate production through Vercel OIDC (`BLOB_STORE_ID`, no static read-write token). SDK adapter also preserves S3/MinIO for local development.                        |
| Background jobs                | Vercel Queues + private `timestate-jobs` Function in Singapore; local pg-boss remains available. Messages carry opaque item identifiers and generation only. Durable DB state, owner checks, retry/lease fencing and idempotence preserved.   |
| Vercel Services                | Root `vercel.json` defines Web, Fastify API, and isolated jobs services; same public host for Web and `/api/*`; no public route or binding to jobs. Validated against Vercel's current public configuration schema.                           |

## Environment and deployment guardrails

- Local `.env` continues using the local database; `.env.neon-development.local` and `.env.production.local` hold separate cloud connection strings and server credentials, are ignored/untracked, and use permissions `0600`. Never publish these files or copy private documents into cloud as a deployment side effect.
- `DATABASE_URL` is pooled for the API. `DIRECT_DATABASE_URL` is used by Drizzle and pg-boss (fallback to local `DATABASE_URL` only when direct is unset).
- On production configure `BETTER_AUTH_URL` and `TIMESTATE_WEB_ORIGIN` as `https://timestate.in`, private server credentials and separate app encryption secrets. Browser routes must route `/api/*` to Fastify on the same domain; do not proxy OAuth callbacks to the frontend SPA fallback.
- Production runtime selects `OBJECT_STORAGE_PROVIDER=blob`, `QUEUE_PROVIDER=vercel`; Vercel injects `BLOB_STORE_ID` through the production OIDC connection. Make sure the project exposes the Vercel system variables. When `VERCEL=1`, the host uses only runtime environment, not a local `.env`, and rejects local Postgres/MinIO/pg-boss configurations. Production secrets are still in the ignored local production file and must be securely synced to production before deployment. Do not copy them to Preview; configure isolated preview resources and credentials before enabling preview API usage.
- Uploads use 512 KiB chunks (well below Vercel's request body limit). The legacy inline JSON path is restricted to 3 MiB in Blob mode; use the chunked import workflow for larger uploads. For binary download use authenticated `GET /api/files/:id/content`; server authorizes owner/action, validates length + hash, streams bytes without a public Blob URL, and disables caching. The existing JSON download remains available for small files and local compatibility.
- Hobby quotas are shared across the Vercel team: Blob 1 GB storage, 10 GB transfer, 10k simple operations, 2k advanced operations; Functions 1M invocations, 4 CPU-hours, 360 GB-hours memory; Queues 1M operations. A limit is not dedicated to Timestate. Application entitlements are separate from provider quotas. No upgrade or on-demand spending was enabled.
- No deployment, push, cloud worker invocation, financial-data migration or billing upgrade has happened.

## Remaining before public deployment

1. Securely sync the production server environment (Neon pooled/direct, OAuth, Resend, Gateway and encryption keys/selectors) to the existing Vercel project; keep preview credentials isolated. The Blob OIDC connection is already in production. No production secrets should be put into Git or frontend environment variables.
2. Verify the Vercel platform build/packaging and the three service routes on the first authorized deployment. The Services and Queues products are in Beta, and local schema/build/tests do not prove hosted delivery or OIDC storage requests.
3. Verify the production Google OAuth consent/privacy-policy setup, GitHub callback, then authorized real magic link. Public launch should occur only after confirming the privacy notice and publishing Google production consent.
4. Run actual same-origin deployment smoke tests using synthetic files only: upload -> private Blob -> queue -> Function -> Neon -> Gateway classification/embedding -> correct category/folder -> summary; streamed download, replay/retry, authorization denial, and AI token/usage metadata. Do not move local financial records as part of rollout.

Local regression can be run with `pnpm check` and `pnpm build`. Neither command deploys or triggers cloud jobs.
