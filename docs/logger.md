# Logging

Apps use [**Pino**](https://getpino.io/) via workspace package [`@timestate/packages/logger`](../src/packages/logger). Do not use `console.*` in application code under `src/apps/*/src`.

## Usage

```typescript
import { createLogger } from "@timestate/packages/logger";

const logger = createLogger({ name: "web", level: env.LOG_LEVEL });
logger.info({ port: env.PORT }, "listening");
```

`LOG_LEVEL` comes from each app’s Zod env (`debug` | `info` | `warn` | `error`). Pino writes structured JSON to stdout (default for Docker and local `pnpm dev`).

## Apps

- **Startup** — create one logger in `main` with `env.LOG_LEVEL`; log listen URL, dependency readiness, and shutdown.
- **HTTP** — pass that logger into the app server; log each request as `logger.info({ method, url }, "request")` (see web and worker `server.ts`).
- **Entrypoint** — if `main` can throw before env is loaded, use a small bootstrap logger (`name` + `level: "error"`) and `logger.fatal({ err }, "startup failed")`; do not use `console.*` under `src/apps/*/src`.

## Package

- Source: [src/packages/logger](../src/packages/logger)
- Export: `createLogger`, `logLevelSchema`, `LogLevel`

Add `"@timestate/packages": "workspace:*"` if missing, export the library from [src/packages/package.json](../src/packages/package.json), and import `@timestate/packages/logger`. Run `pnpm install` after changing workspace dependencies.

## Operator observability (API and import jobs)

Pino remains the essential operational log sink: structured ISO timestamp, severity, static message and app/module/procedure, generated request/correlation ID, safe status/error code, duration and aggregate counters. Vercel writes at matching native console severity; routine successful reads are debug, mutations and meaningful job outcomes info, recoverable blockers/retries warn, unexpected failures error. Do not log raw URLs, document/owner IDs, names, hashes, SQL/parameters, text, prompts, credentials, cookies, headers, arbitrary errors or provider responses. The audit ledger is independent and remains enabled regardless of trace settings.

Use the shared OpenTelemetry helper for static spans across API/RPC/auth, storage, database owner transactions, queue publishing/consumption, document verification/extraction/OCR/embedding/classification, index persistence and notification changes. Queue trace context carries only an internally generated validated W3C traceparent and generated correlation UUID, never baggage or personal data; legacy queue messages remain accepted. Reject malformed optional context. Auto external fetch instrumentation is disabled, with export-time attribute/event safety filtering; custom spans contain no document data or raw exceptions. Register the Vercel SDK once in the API and jobs entry points only; no exporter/drain or paid product is added by the app. The Vercel runtime propagator is selected via SDK `auto` and extracted at each invocation boundary with an empty carrier, never public HTTP traceparent/tracestate/baggage. `parentbased_always_off` avoids independent custom trace roots, follows the runtime-selected parent or a sampled validated private queue producer. One span has only one parent: a sampled producer remains the consumer's parent with a trace-context-only link to a separately traced native worker invocation; an unsampled producer does not suppress a selected native worker trace. Unit tests use the pinned actual SDK with a synthetic runtime context and 1/100 selected requests; the deployed native-to-app and queue linkage must be verified after the grouped release. The pinned SDK treats a present runtime root context as selected (normalizes zero flags to sampled); do not infer the live sample rate from local fixtures. Static Web CDN traces provide routing/cache timing only, so keep Web baseline off and use consented Speed Insights plus on-demand session traces for routing debugging.

Operator controls: use Vercel project's native Observability/Tracing sampling and enable/disable controls (where available, dynamic without application redeploy). Start from a 1% baseline, temporary targeted QA-only 100% rule only with approval and remove it after verification; monitor current credit/trace usage in the team's Usage dashboard before and after. Disable traces via platform controls; if unavailable use standard `OTEL_SDK_DISABLED=true` (configuration redeployment required); `LOG_LEVEL` may reduce routine successful logs (redeployment required) but use at least `warn` so failures are not suppressed. This does not disable essential audit/security records or user in-app notification state. Standard consent-gated Web Analytics/Speed Insights are independently controlled via Vercel settings and consent; never expose operator toggles to normal end users.

Custom Metrics are opt-in with `VERCEL_CUSTOM_METRICS_ENABLED=1` in the Vercel server environment (redeploy required; off by default). Emit only newly committed terminal upload outcomes and processing generations, finite elapsed milliseconds, stored bytes and aggregate measured AI usage by closed provider/purpose labels (never charged estimates or unknown counts). Classification metric tags describe classified/review/not-attempted, not financial categories. Retried deliveries that do not transition the authoritative row emit nothing. Metrics are best-effort after commit, not a financial ledger; a crash after commit may omit a sample and must not induce replay. The current published rate is $1.20 per million emissions; verify account Custom Metrics eligibility/credit before enabling, no upgrade purchase. Disable with the native operator feature where available or remove the opt-in and redeploy. The core logs, audit and actual AI usage ledger remain unchanged.

### Native rule commands (operator only)

```sh
# Read current configuration and preserve any existing unrelated rules.
vercel --scope jayantrohila traces config ls --project timestate --json
# Establish the approved bounded baseline after an instrumented deployment passes verification.
vercel --scope jayantrohila traces config set 1 --environment production --project timestate
# Optional temporary QA path, narrowly scoped and removed immediately after inspection.
vercel --scope jayantrohila traces config set 100 /api/rpc/library/importProcess --environment production --project timestate
vercel --scope jayantrohila traces config remove /api/rpc/library/importProcess --environment production --project timestate
# Stop the default production rule while leaving deliberate per-path rules intact.
vercel --scope jayantrohila traces config remove --environment production --default --project timestate
# Stop all production rules only after reviewing the confirmation list; `any`/preview may have separate rules.
vercel --scope jayantrohila traces config remove --environment production --project timestate
```

Documentation: https://vercel.com/docs/cli/traces and https://vercel.com/docs/tracing/instrumentation. `config ls` showing `enabled:false` and no rules means no trace collection. Rule changes are native project configuration, not code deployment; `OTEL_SDK_DISABLED` and custom-metrics env switches instead require redeployment.
