# @timestate/timestate-jobs

Private Vercel Function service. The import workflow receives durable Vercel Queue callbacks; it does not listen on a port, run pg-boss, or expose an HTTP ingress. The API and jobs services must remain in the same Vercel project.

- Topic: `timestate-import-workflow-v1`
- Function source: `api/import-workflow.ts`
- Root service configuration: `functions["api/import-workflow.ts"].experimentalTriggers` with `type: "queue/v2beta"`, matching topic, `retryAfterSeconds: 60`; set `maxDuration: 300`.
- The root `vercel.json` must not include a public rewrite or binding to this service.
- Runtime configuration: `QUEUE_PROVIDER=vercel`; shares the same cloud database, storage, and AI provider configuration as the API. The local API continues using pg-boss.

Run `pnpm --filter @timestate/timestate-jobs check-types` and `pnpm --filter @timestate/timestate-jobs test` after changes. Test fixtures do not contact Vercel, Neon, or document storage.
