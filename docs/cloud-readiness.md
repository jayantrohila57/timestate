# Timestate cloud readiness

## Prepared and verified (29 December 2026)

| Resource                       | Status                                                                                                                                                                                                                                        |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel project / custom domain | `timestate.in` and `www.timestate.in` DNS verified; www redirects to apex. Project has not been deployed.                                                                                                                                     |
| Neon                           | Dedicated Singapore Free project, PostgreSQL 18.7. Isolated development and production branches; distinct roles/credentials; 20/20 identical migrations, 33 tables, 306 columns, vector 0.8.7. Both branches have zero application data rows. |
| Auth                           | Google and GitHub development/production OAuth apps created, Chrome development login verified for each. Google production app must be published only after domain and public privacy-policy verification.                                    |
| Resend                         | `auth.timestate.in` DNS verified, sending-only domain-restricted key, incoming mail disabled and tracking not enabled. Real email delivery is reserved for deployment.                                                                        |
| Cloud AI                       | Gateway primary. Separate direct Gemini free-tier key passed synthetic inference tests; production Gemini is policy-blocked until data-safe paid terms are approved. Ollama is development-only.                                              |

## Environment and deployment guardrails

- Local `.env` continues using the local database; `.env.neon-development.local` and `.env.production.local` hold separate cloud connection strings and server credentials, are ignored/untracked, and use permissions `0600`. Never publish these files or copy private documents into cloud as a deployment side effect.
- `DATABASE_URL` is pooled for the API. `DIRECT_DATABASE_URL` is used by Drizzle and pg-boss (fallback to local `DATABASE_URL` only when direct is unset).
- On production configure `BETTER_AUTH_URL` and `TIMESTATE_WEB_ORIGIN` as `https://timestate.in`, private server credentials and separate app encryption secrets. Browser routes must route `/api/*` to Fastify on the same domain; do not proxy OAuth callbacks to the frontend SPA fallback.
- No deployment, push, cloud worker startup, financial-data migration or billing upgrade has happened.

## Remaining infrastructure before public deployment

1. Private managed object storage adapter (Vercel Blob or explicit S3-compatible provider), owner-authorized downloads/uploads and parity tests against local MinIO.
2. Durable background-worker runtime. Ordinary Vercel Functions cannot depend on the permanently running local pg-boss polling loop. Choose a push-driven Vercel Queue/Workflow adapter or an explicitly approved always-running worker. Keep local pg-boss and schema support until that runtime is verified.
3. Vercel Services deployment configuration for the Vite Web SPA and Fastify backend, with same-origin routing, production-only server secrets, direct/pooled database configuration and worker isolation. Validate preview/production callback URLs and the public legal/privacy pages before publishing Google sign-in.
4. Actual deployment smoke test: authentication, one real Resend magic link to an authorized recipient, private uploads, processing, AI usage, organization and search using synthetic files only.
