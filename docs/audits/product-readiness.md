# Timestate product readiness audit

> **Superseded for integration wiring** by [Integration](../integration.md) (bank, MCP, worker, CORS, etc.). Keep this page for the original product-vision gap analysis; do not treat live-stack probes below as current without re-running them on today’s commit.

**Snapshot:** 6 December 2026, checkout `457e59b`.  
**Scope:** The 15 original requirements for a local-first financial document workflow, starting with bank statements. This audit covers `src/apps`, `src/packages`, `src/feature`, `src/module`, and `src/infra`. The checkout was clean when inspection started.

**Finding:** The weighted completion estimate is **5.49% for the product vision** and **9.50% for the first upload-and-organize milestone**. These figures credit a few working components, such as authenticated API sessions and file inspection utilities. Timestate cannot yet complete a single bank statement journey. The API serves auth and health. The web app serves a localized landing page. There is no document record, upload session, statement parser, reconciliation flow, or current worker app in the checkout.

**Most important next step:** Deliver one authenticated vertical slice that uploads a PDF bank statement to private MinIO storage, verifies the stored bytes, and lets the owner list it and edit its metadata in the web app. Use that slice to prove private access and recovery from an interrupted upload. AI, extraction, and MCP need this durable document boundary.

## Evidence and scope limits

| Evidence level | How it was used                                                                                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implemented    | Executable code exists in the checkout. A package dependency, comment, design, or UI placeholder earns no credit by itself.                                                   |
| Integrated     | A current app invokes the behavior through a supported entry point. A re-export alone does not count.                                                                         |
| Test coverage  | The listed automated checks exist in source. A mocked or in-memory integration check supports only the boundaries it exercises.                                               |
| Observed live  | A read-only request to the already running local stack returned the stated result. It does not attest to the exact deployed Git revision or prove an end-to-end product flow. |

I inspected the working source, SQL migrations, manifests, current Compose definitions, and relevant tests. I did not run migrations, create accounts or jobs, upload files, write to services, start containers, or install dependencies. `pnpm verify` was deliberately omitted because it begins with a frozen install and its queue integration test can migrate the schema and create a queue. The evidence here is code inspection plus the live read-only probes below and a documentation check. [Full gate](../../scripts/repo-ci.sh), [queue integration test](../../src/packages/queue/src/queue.integration.test.ts).

| Live probe                                         | Observed result                                                                                                                                                                                                                    |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web `GET :4000/en-IN`                              | HTTP 200 HTML. This establishes serving the SPA, whose source defines the locale landing page. Browser rendering and sign-in were outside this audit’s live checks.                                                                |
| API `GET /api/rest/auth/session`                   | HTTP 200 with an anonymous success envelope, `data: null`.                                                                                                                                                                         |
| API `GET /api/rest/health/{db,storage,ai}/ok`      | All three HTTP 200, each with `data.ok: true`. The checks are SQL reachability, listing buckets, and Ollama model-list endpoint reachability respectively.                                                                         |
| API reference and spec                             | Both HTTP 200. The live spec is OpenAPI 3.1 with 11 paths, all auth or health.                                                                                                                                                     |
| API `GET /api/mcp`                                 | HTTP 404. The current API server has no MCP mount.                                                                                                                                                                                 |
| API sign-in preflight from `http://localhost:4000` | HTTP 404 and no `Access-Control-Allow-Origin`. The separate frontend origin cannot use this cross-origin JSON flow as deployed.                                                                                                    |
| Compose process inventory                          | Web, API, PostgreSQL, MinIO, and Ollama reported healthy. A backup invocation and an old worker container were present. The current source and Compose file have no worker service, so the running worker earns no product credit. |

Evidence for the probes and routing boundaries: [API routing](../../src/apps/timestate-api/src/server/server.client.ts), [router composition](../../src/apps/timestate-api/src/rpc/rpc.router.ts), [Compose definition](../../src/infra/compose/docker-compose.yml), [web host](../../src/infra/compose/services/timestate-web/nginx.conf).

## Weighted completion

The scores are estimates of delivered capability within each requirement, rounded to coarse increments except where split into explicit subcriteria. **0%** means there is no requirement-specific behavior that earns credit. **5–15%** means a concrete supporting behavior exists with the main user journey absent. **30%** for identity and governance credits working email/password session procedures and limited reusable guard and audit logic. **100%** requires the acceptance journey to work end-to-end across real application boundaries. Documentation, dependency counts, healthy containers, and framework scaffolding do not raise a requirement score by themselves.

Product weights prioritize creating a safe statement workflow and obtaining correct, reconciled financial data. Upload, organization, extraction, validation, data storage, and background processing make up 58% of the total. AI suggestions, MCP, and reporting have smaller weights because their value depends on those foundations. The weights and scores are judgment calls, not measured delivery velocity.

| #   | Requirement                                     |   Weight | Completion | Weighted points |
| --- | ----------------------------------------------- | -------: | ---------: | --------------: |
| 1   | Private uploads and presigned URLs              |      12% |        12% |            1.44 |
| 2   | Upload progress and technical inspection        |       5% |        12% |            0.60 |
| 3   | Document organization                           |       8% |         0% |            0.00 |
| 4   | AI classification and suggestions               |       4% |         0% |            0.00 |
| 5   | Review and confirmation                         |       4% |         0% |            0.00 |
| 6   | PDF, Excel, and CSV extraction                  |      12% |         0% |            0.00 |
| 7   | Financial validation and reconciliation         |      10% |         0% |            0.00 |
| 8   | Structured financial storage                    |       8% |         0% |            0.00 |
| 9   | Persistent background processing                |       8% |        10% |            0.80 |
| 10  | Realtime and persistent notifications           |       4% |         5% |            0.20 |
| 11  | Analysis, reporting, and search                 |       6% |         0% |            0.00 |
| 12  | Local AI, embeddings, and semantic search       |       5% |        10% |            0.50 |
| 13  | Auth, authorization, actions, events, and audit |       5% |        30% |            1.50 |
| 14  | Authorized MCP access                           |       3% |         5% |            0.15 |
| 15  | Functional workflow frontend                    |       6% |         5% |            0.30 |
|     | **Product total**                               | **100%** |            |  **5.49 / 100** |

Weighted points = requirement weight × completion ÷ 100. The first milestone uses the same requirement scores and a smaller denominator of scope. Its acceptance scenario is: sign in, upload one private bank statement, see byte progress and verified metadata, organize it, and retrieve the same record after reload. Extraction and AI are outside this milestone.

| Milestone gate                                           |   Weight | Completion basis | Weighted points |
| -------------------------------------------------------- | -------: | ---------------: | --------------: |
| Private upload, finalization, and owner-scoped retrieval |      35% |          R1, 12% |            4.20 |
| Byte progress and verified technical metadata            |      15% |          R2, 12% |            1.80 |
| Durable names, folders, categories, tags, and dates      |      30% |           R3, 0% |            0.00 |
| Auth, ownership enforcement, and attributable actions    |      10% |         R13, 30% |            3.00 |
| Browser workflow                                         |      10% |          R15, 5% |            0.50 |
| **First milestone total**                                | **100%** |                  |  **9.50 / 100** |

The milestone auth credit comes from session handling. Document ownership and tracking remain unearned. The frontend credit reflects its functioning locale transition, with zero document screens. Neither weighted estimate implies a usable product workflow today.

## Requirement-by-requirement findings

### 1. Secure private uploads and presigned URLs — 12%

- **Implemented and integrated.** API startup creates the S3-compatible client and attempts bucket initialization. A public health check lists buckets and was observed live.
- **Partial and unwired.** The object-storage feature implements server-side put, get, head, delete, and list primitives. Its mock tests cover object-storage behavior, but no app procedure issues a document PUT, download, or finalize operation. Bucket existence and reachability do not establish private access policy.
- **Missing.** Scoped short-lived presigned URLs, upload intent and expiration, owner-bound keys, strict size/type enforcement against actual stored bytes, completion and checksum verification, authenticated downloads, and orphan cleanup. No product storage policy was found.
- **Dependency and remaining work.** Add document identity and authorization before signing any storage operation. Use separate browser-reachable and service endpoints where needed, limit storage permissions and configure the chosen browser origin. Test expired URLs, cross-user access, invalid bytes, retries, and cleanup.
- **Evidence.** [S3 client](../../src/packages/storage/src/storage.client.ts), [storage feature](../../src/feature/object-storage/src/object-storage.client.ts), [mock tests](../../src/feature/object-storage/src/object-storage.client.test.ts), [API startup](../../src/feature/api-host/src/api-host.runtime.ts), [MinIO Compose](../../src/infra/compose/services/minio/compose.yml).

### 2. Live upload progress and technical inspection — 12%

- **Implemented.** Helpers sanitize filenames, identify extension and MIME, optionally sniff bytes, and return supplied size and modification time. Validation checks size and optional extension, declared MIME, and declared/detected mismatch. Browser and Node chunk readers and incremental SHA-256 are available.
- **Partial and unwired.** Relevant utilities have detection/validation and Node stream tests. Nothing connects them to browser upload progress or inspection of durable objects. Supplied size or MIME and a missing magic-byte result are insufficient for trusted validation.
- **Missing.** Browser byte progress and cancel/retry controls, server-normalized verified size/MIME/checksum, and format-specific technical metadata such as PDF page count, workbook sheets, CSV encoding or headers.
- **Dependency and remaining work.** Connect progress to bytes actually transmitted. At finalization inspect the stored object with bounded reads and format-aware rules. Persist and display declared versus verified metadata.
- **Evidence.** [Metadata](../../src/packages/files/src/files.metadata.ts), [validation](../../src/packages/files/src/files.validation.ts), [chunk reader](../../src/packages/files/src/files.stream.browser.ts), [hashing](../../src/packages/crypto/src/crypto.hash.ts), [file tests](../../src/packages/files/src/).

### 3. Names, folders, categories, tags, dates, and ranges — 0%

- **Implemented, partial, and unwired.** No document organization behavior found. Filename sanitization and date/locale formatting are generic helpers. The placeholder `app_meta` table does not model documents.
- **Missing.** Document identity and ownership, rename and move, folder/category/tag records and relations, creation or statement-generation date, coverage range, and list/filter APIs and screens.
- **Dependency and remaining work.** Establish an owned document schema and an immutable original-object reference. Keep upload time, document generation date, statement period, and display locale distinct. Add validations, relevant indexes, and persistence/reload tests.
- **Evidence.** [Database schema](../../src/packages/db/src/db.schema.ts), [migrations](../../src/packages/db/drizzle/), [only current module](../../src/module/health/), [web route definitions](../../src/apps/timestate-web/src/routes/).

### 4. AI-assisted document classification and suggestions — 0%

- **Implemented, partial, and unwired.** Ollama connectivity exists as infrastructure and a health route. There is no document-specific classifier or suggestion implementation to wire.
- **Missing.** Text input preparation, prompts or classifier, structured category/tag/date suggestions, confidence or uncertainty, and explicit accept/edit/reject controls.
- **Dependency and remaining work.** Start from an authorized document with verified metadata and bounded text. Validate model output, keep suggestions separate from confirmed data, and test on representative synthetic statements. Keep file contents local and treat them as data rather than model instructions.
- **Evidence.** [Ollama package](../../src/packages/ollama/src/), [AI health](../../src/module/health/src/ai/), [feature inventory](../../src/feature/), [root router](../../src/apps/timestate-api/src/rpc/rpc.router.ts).

### 5. User review and confirmation before processing — 0%

- **Implemented, partial, and unwired.** No persisted review state, confirmation action, or processing gate exists. A signed-in session can identify a future reviewer but is not a review workflow.
- **Missing.** Review screen and source preview, suggestions and manual edits, versioned confirmation, recorded reviewer, idempotent confirmation, and processing eligibility rules.
- **Dependency and remaining work.** Define document states such as uploaded, needs review, confirmed, processing, and failed. Bind confirmation to a particular metadata/file version. Have the server reject premature enqueue and validate that a repeated confirmation does not create duplicate work.
- **Evidence.** [Web routes](../../src/apps/timestate-web/src/routes/), [API router](../../src/apps/timestate-api/src/rpc/rpc.router.ts), [schema](../../src/packages/db/src/db.schema.ts), [generic audit recorder](../../src/feature/audit/src/audit.recorder.ts).

### 6. Financial document extraction from PDF, Excel, and CSV — 0%

- **Implemented, partial, and unwired.** Generic bytes and file-type helpers exist. Source inspection found no parser, workbook/CSV import, document OCR, or statement extraction service.
- **Missing.** PDF text/table parsing, Excel worksheet/cell parsing, CSV parsing and delimiter/encoding handling, normalization, rejected-row handling, and source mapping. Scanned and encrypted PDFs have no defined behavior.
- **Dependency and remaining work.** Prove one explicitly supported bank layout with synthetic or redacted fixtures. Preserve source page, cell, or row evidence for each output. Expand to Excel and CSV with separate fixture sets, and handle unsupported layouts explicitly.
- **Evidence.** [File detector](../../src/packages/files/src/files.detect.ts), [file package manifest](../../src/packages/files/package.json), [module inventory](../../src/module/), [root router](../../src/apps/timestate-api/src/rpc/rpc.router.ts).

### 7. Financial validation and reconciliation — 0%

- **Implemented, partial, and unwired.** Zod, file validation, hashes, and generic envelopes exist. There is no reconciliation behavior or financial validation code to integrate.
- **Missing.** Opening and closing balance checks, transaction-total reconciliation, duplicate and coverage checks, amounts/currencies and debit/credit rules, source comparison, discrepancy review, and reproducible corrections.
- **Dependency and remaining work.** Define exact decimal and currency semantics plus a normalized extraction contract with provenance. Reconcile opening balance, signed transactions, and closing balance where the source supports them. Keep discrepancies visible, preserve the original, and prevent unreviewed or invalid results from becoming confirmed facts.
- **Evidence.** [File validation scope](../../src/packages/files/src/files.validation.ts), [database schema](../../src/packages/db/src/db.schema.ts), [health-only module](../../src/module/health/), [API composition](../../src/apps/timestate-api/src/rpc/rpc.router.ts).

### 8. Structured financial data in PostgreSQL — 0%

- **Implemented and integrated.** Drizzle/pg is wired for Better Auth and live DB health. Checked-in application tables are `app_meta`, `audit_log`, and Better Auth `user`, `session`, `account`, and `verification`. The auth account table stores login-provider accounts, not bank accounts.
- **Partial and unwired.** A Postgres audit adapter exists. Database availability and a working persistence layer for identity do not establish financial storage.
- **Missing.** Statement, bank account, transaction, owner, source provenance, extraction version, and reconciliation models, migrations, keys, constraints, and indexing.
- **Dependency and remaining work.** Add the documents tables for the first slice. Add financial tables after agreeing the extraction and reconciliation contracts. Use exact amounts and currency, unique and foreign-key invariants, owner-aware queries, migrations, and representative DB tests.
- **Evidence.** [App schema](../../src/packages/db/src/db.schema.ts), [auth schema](../../src/packages/db/src/db.auth.schema.ts), [SQL migrations](../../src/packages/db/drizzle/), [database client](../../src/packages/db/src/db.client.ts).

### 9. Persistent jobs, retries, progress, and cancellation — 10%

- **Implemented.** The queue package wraps pg-boss creation, startup, shutdown, and health. The integration test, when a DB is reachable, starts pg-boss, creates a queue and sends/consumes a test job.
- **Partial and unwired.** The current source and Compose definitions contain no worker process or app producer. The already-running legacy container does not establish reproducibility from this checkout or document processing.
- **Missing.** Persisted product job identity and lifecycle, retry/backoff policies, cancellation semantics, durable per-job progress, duplicate enqueue prevention, restart recovery, and a jobs API/UI.
- **Dependency and remaining work.** Build the first document processing job on a confirmed document revision. Define bounded retries, idempotent output writes, cooperative cancellation, and durable progress storage. Test restart, retry, duplicate delivery, and terminal states with a disposable DB.
- **Evidence.** [Queue client](../../src/packages/queue/src/queue.client.ts), [integration test](../../src/packages/queue/src/queue.integration.test.ts), [app inventory](../../src/apps/), [Compose](../../src/infra/compose/docker-compose.yml).

### 10. Realtime updates and persistent user notifications — 5%

- **Implemented.** An in-process event bus and realtime hub have a bridge and a unit test.
- **Partial and unwired.** The bridge can fan out events to process-local listeners. No current app uses it for user updates. Event listener failures are swallowed and state does not survive process restart.
- **Missing.** Persistent, owner-scoped notification records and read state, delivery across worker/API processes, cursor/reconnect behavior, SSE or another live channel, and browser consumption.
- **Dependency and remaining work.** Persist job status and notification events before adding push. A polling UI for durable progress can precede realtime. Later stream only permitted events and use the store for replay.
- **Evidence.** [Event bus](../../src/feature/events/src/events.bus.ts), [realtime bridge](../../src/feature/realtime/src/realtime.bridge.ts), [bridge test](../../src/feature/realtime/src/realtime.bridge.test.ts), [schema](../../src/packages/db/src/db.schema.ts).

### 11. Financial analysis, reporting, and search — 0%

- **Implemented, partial, and unwired.** Locale and formatting primitives exist. No owner-scoped domain query, reporting engine, or search capability is implemented.
- **Missing.** Transaction and document queries, filtering, aggregation, reports, search indexing, provenance and drill-down, and analysis screens or exports.
- **Dependency and remaining work.** Require reconciled, structured transactions first. Start with deterministic owner-scoped search, filters, and monthly totals with explicit currency rules. Build charts and reports on the same query model.
- **Evidence.** [Router](../../src/apps/timestate-api/src/rpc/rpc.router.ts), [database schema](../../src/packages/db/src/db.schema.ts), [locale formats](../../src/feature/intl/src/intl.formats.ts), [web routes](../../src/apps/timestate-web/src/routes/).

### 12. Local AI, embeddings, and semantic search — 10%

- **Implemented and integrated.** The API initializes a local Ollama client and has a working reachability endpoint. The package can list installed models.
- **Partial and unwired.** Ollama integration test code invokes text generation and embedding with specific local models and can skip based on availability. Those calls are in tests, not an application inference pipeline. The live health probe did not generate or embed text.
- **Missing.** Application inference and embedding calls, versioned model/chunk metadata, vector storage/indexes, authorized retrieval, reindexing, deletion propagation, and evaluation.
- **Dependency and remaining work.** Establish reliable extracted text and immutable document revisions. Add a local inference boundary and background generation of owner-scoped embeddings around validated data. Test retrieval on representative data and probe actual models separately from basic health.
- **Evidence.** [Ollama client](../../src/packages/ollama/src/ollama.client.ts), [model listing](../../src/packages/ollama/src/ollama.models.ts), [integration tests](../../src/packages/ollama/src/ollama.integration.test.ts), [AI health repository](../../src/module/health/src/ai/ai.repository.ts), [migrations](../../src/packages/db/drizzle/).

### 13. Authentication, authorization, actions, events, and audit — 30%

- **Implemented and integrated.** Better Auth provides email/password signup, sign-in, session and sign-out through both transports. API context resolves the cookie into user ID and roles and rejects banned user sessions. App tests exercise cookies, rejected requests, session reuse across REST/RPC, and sign-out with a real Better Auth instance backed by memory. Only anonymous live lookup was exercised in this audit.
- **Partial and unwired.** The authenticated procedure guard, role policy, action catalog, event bus, audit recorder, and Drizzle store exist. Unit tests cover pieces of them. The current mounted auth and health procedures do not establish a protected domain mutation with resource ownership or integrated action/audit enforcement.
- **Missing.** Document capability/ownership policy, permission and actor context at job and MCP boundaries, product action/event catalogs, durable audit at mutation time, and authenticated frontend session handling.
- **Dependency and remaining work.** Define authorization around the first document write and read. Record the stable action ID, actor, document ID, and outcome without storing credentials or statement contents. Test denied cross-user operations and verify persisted audit with PostgreSQL.
- **Evidence.** [Auth procedures](../../src/feature/auth/src/auth.rpc.ts), [session resolver](../../src/feature/auth/src/auth.session.ts), [API HTTP tests](../../src/apps/timestate-api/src/server/server.client.test.ts), [guard](../../src/packages/rpc/src/rpc.procedures.ts), [policy](../../src/feature/permissions/src/permissions.policy.ts), [actions](../../src/feature/actions/src/actions.registry.ts), [audit store](../../src/feature/audit/src/audit.drizzle.ts).

### 14. Authorized MCP access — 5%

- **Implemented.** The oRPC-to-MCP registrar can filter procedure paths and generate JSON Schema. The action metadata can derive an allowlist. Health `whoami` carries tool metadata and there is filter unit coverage.
- **Partial and unwired.** Conversion and allowlist mechanics exist but there is no current transport mount or running tool registry. The live MCP URL returned 404.
- **Missing.** MCP host/transport, client discovery and authorization, grants and revocation, tool-level permission and ownership enforcement, and product tools with output minimization. No current inbound OAuth integration is present.
- **Dependency and remaining work.** First ship protected product actions with reliable audits. Expose an explicitly allowed read-only tool per grant and test denied scopes, revoked grants, and cross-user access before exposing mutations.
- **Evidence.** [Registrar](../../src/packages/mcp/src/mcp.registrar.ts), [filter test](../../src/packages/mcp/src/mcp.filter.test.ts), [action allowlist](../../src/feature/actions/src/actions.mcp.ts), [tool metadata](../../src/module/health/src/session/whoami/whoami.route.ts), [actual API mounts](../../src/apps/timestate-api/src/server/server.client.ts).

### 15. Functional workflow frontend — 5%

- **Implemented and integrated.** Vite/React SPA boots with TanStack Router and Query, localized route redirects, a locale provider and a language switcher. Source has a landing-page render test. Running Nginx served the entry HTML.
- **Partial and unwired.** The app displays the API origin and exports a locale-header helper. There is no connected API client, login flow or authenticated product screen. Query provider and router scaffolding alone earn no workflow credit.
- **Missing.** Sign-in and session UX, document intake with progress, library and metadata edits, review and confirmation, job status/retries, discrepancy review, notifications, search, and analysis screens.
- **Dependency and remaining work.** Connect web and API under a coherent origin/session design. Add one document list and upload/editor flow first. Prove it from fresh sign-in through reload before expanding UI or navigation structure.
- **Evidence.** [Web startup](../../src/apps/timestate-web/src/main.tsx), [locale route](../../src/apps/timestate-web/src/routes/$locale/route.tsx), [home](../../src/apps/timestate-web/src/routes/$locale/index.tsx), [render test](../../src/apps/timestate-web/src/home.route.test.tsx), [locale header helper](../../src/apps/timestate-web/src/lib/request-intl.ts), [Nginx routing](../../src/infra/compose/services/timestate-web/nginx.conf).

## Readiness by layer

| Area                     | Assessment                                                       | Evidence and constraints                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Infrastructure           | **Usable for local development, incomplete for sensitive data.** | Compose provides PostgreSQL, MinIO, optional Ollama, Fastify API and SPA. Persistent volumes, checks, and backup/restore scripts are present. Live dependency pings succeeded. No restore rehearsal, backup encryption, retention verification, least-privilege storage proof, or actual financial dataset was assessed. [Compose](../../src/infra/compose/docker-compose.yml), [backup implementation](../../src/infra/compose/services/backup/backup-entrypoint.sh).            |
| Shared packages          | **Several viable primitives.**                                   | Storage, files, hashes, DB, Fastify, RPC, time, logging, queue, Ollama, env and errors have real code and test coverage. Missing product-facing presigning, verified intake, model inference contracts, and persistence of job progress. [Packages](../../src/packages/).                                                                                                                                                                                                         |
| Features                 | **Auth, host composition and locale support integrated.**        | Object storage startup and request context are wired. Permissions, audit and event/realtime libraries remain mostly independent of app execution. No AI feature. [Features](../../src/feature/), [RPC context](../../src/feature/api-host/src/api-host.rpc-context.ts).                                                                                                                                                                                                           |
| Business modules         | **Absent.**                                                      | Health is the only module. There are no documents, statements, transactions, or reconciliation modules or services. [Modules](../../src/module/).                                                                                                                                                                                                                                                                                                                                 |
| API                      | **Platform baseline working.**                                   | The standalone Fastify process mounts oRPC and REST with generated Scalar docs. Auth and health are the whole mounted surface. Scope-aware business routes, coordinated timeouts/shutdown, and browser-to-API deployment setup are needed. [API server](../../src/apps/timestate-api/src/server/server.client.ts), [REST transport](../../src/packages/rpc/src/rpc.rest.ts).                                                                                                      |
| Worker                   | **No reproducible worker in source.**                            | pg-boss wrapper and integration test exist. The running legacy container is outside current Compose definitions. [Queue](../../src/packages/queue/), [apps](../../src/apps/), [Compose](../../src/infra/compose/docker-compose.yml).                                                                                                                                                                                                                                              |
| Frontend                 | **Localized landing page.**                                      | The browser shell and locale switching are implemented. Separate origins lack a live working credentialed preflight, and there is no same-origin API proxy in current Nginx configuration. [Home route](../../src/apps/timestate-web/src/routes/$locale/index.tsx), [Nginx](../../src/infra/compose/services/timestate-web/nginx.conf).                                                                                                                                           |
| Security and reliability | **Incomplete for real statements.**                              | Cookie identity and a production auth-secret requirement are in place. Document isolation, size enforcement, logging/data-retention policy, recovery, and ownership tests are missing. API and dependencies are published on wildcard interfaces in the observed Compose stack. [Auth env](../../src/packages/config/src/apps/timestate-api.env.ts), [Compose service configs](../../src/infra/compose/services/), [runtime](../../src/feature/api-host/src/api-host.runtime.ts). |
| End-to-end product       | **No complete journey.**                                         | No user can securely upload, organize, confirm, extract, reconcile, and analyze a statement through this source. Current live probes cover platform dependencies and existing read-only surfaces.                                                                                                                                                                                                                                                                                 |

Local-first currently means the supplied services can run on one machine. The repo does not define offline browser editing, client-only storage, or synchronization. If those are required, they need a separate acceptance decision. Scalar loads a CDN script in the browser. That does not establish an internet dependency for core data processing, but the docs are not fully offline as configured. [REST reference configuration](../../src/packages/rpc/src/rpc.rest.ts).

## Architectural gaps and opportunities to simplify

1. **Define the document boundary first.** There is no module that owns document state, storage identity, access, or transitions. Keep one document module in the existing API and add a worker process when the first processing feature needs one. There is no evidence that separate services for upload, organization, bank extraction, or audit would help at this stage.
2. **Make web/API origin and storage origin explicit.** The live UI/API separation currently fails credentialed JSON preflight, and auth checks compare origin to the configured base URL. A same-origin reverse proxy is one option. Explicit credentialed CORS plus aligned trust and cookie settings is the other. Browser presigned URLs also require the browser to reach the selected MinIO address and a narrow bucket CORS configuration. The internal Compose hostname alone is insufficient. [Nginx](../../src/infra/compose/services/timestate-web/nginx.conf), [Auth checks](../../src/feature/auth/src/auth.rpc.ts), [API Compose](../../src/infra/compose/services/timestate-api/compose.yml).
3. **Make Postgres and object storage agree on finalization.** Maintain a pending upload with an owner, expiry, and server-assigned object key. Verify the object and finalize idempotently. Design for storage succeeds/DB fails, duplicate finalize, and abandoned uploads. Use persistent state before adding an event-driven workflow.
4. **Draw a clear boundary around untrusted files and AI.** The generic validator accepts caller-supplied properties and the object helper can read an entire object into memory. Use bounded reads and size limits before processing, enforce real content validation, and keep statements, tokens, and raw parser/provider output out of normal logs. General error helpers can return underlying exception messages and RPC logs include the envelope message. Public health failures and future document endpoints need a clear outward error policy. [File validation](../../src/packages/files/src/files.validation.ts), [object reads](../../src/feature/object-storage/src/object-storage.client.ts), [error helpers](../../src/packages/errors/src/errors.problem.ts), [RPC logging](../../src/packages/rpc/src/rpc.envelope.ts).
5. **Harden local deployment around financial data.** Current Compose publishes storage, DB, and inference ports without an explicit loopback host binding and supplies local defaults for PostgreSQL/MinIO. The API uses the configured root MinIO identity. Use tighter service accounts and network exposure appropriate to the intended local deployment. Backups use a DB dump and a bucket mirror, so define archive access, retention and safe coordinated restore before relying on them for documents. No claim is made about live credential strength or encryption at rest. [Postgres](../../src/infra/compose/services/postgres/compose.yml), [MinIO](../../src/infra/compose/services/minio/compose.yml), [API service](../../src/infra/compose/services/timestate-api/compose.yml), [backup and restore](../../src/infra/compose/services/backup/backup-entrypoint.sh).
6. **Tie lifecycle to the server.** Signal handling destroys S3 and closes Postgres in the runtime package, with no matching Fastify drain in the listener code. Startup attempts bucket setup asynchronously and treats failure as a warning. Coordinate readiness, bounded dependency calls and shutdown before adding long document operations. [Runtime](../../src/feature/api-host/src/api-host.runtime.ts), [listen path](../../src/apps/timestate-api/src/server/server.listen.ts).
7. **Avoid adding abstraction ahead of the first use case.** The Fastify wrapper, API-host singleton, and app composition are three layers for one current HTTP host. That can be reasonable while they enforce clear boundaries, but app-specific env and shutdown have one concrete owner. There is no demonstrated need for more factories or a generic workflow framework. The health module also repeats four layers for small probes. Reuse this layout where it isolates real policy and IO, and keep trivial flows compact. [Fastify factory](../../src/packages/fastify/src/fastify.client.ts), [API host runtime](../../src/feature/api-host/src/api-host.runtime.ts), [health module](../../src/module/health/src/).
8. **Keep transport contracts in proportion to consumers.** REST and RPC share a router, while status translation, schema conversion, and named documentation examples introduce another contract to maintain. The sign-in rejection branch in REST checks a route path, a signal to use stable outcomes as real business cases arrive. Preserve transport tests and avoid turning every new internal action into a REST or MCP surface by default. Use the existing audit/event/realtime components only where a real product need and ownership model justify them. [REST adapter](../../src/packages/rpc/src/rpc.rest.ts), [API integration tests](../../src/apps/timestate-api/src/server/server.client.test.ts).

## Prioritized remaining work

| Priority | Deliverable                                                                                                                                                                                                                  | Evidence required to close it                                                                                                                                                                                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1        | **One private, owned PDF document intake and organization slice.** Model an owned document and upload intent, sign the object write, verify it at finalization, and connect web login, progress, list, and metadata editing. | Real browser + Fastify + PostgreSQL + MinIO test. Upload a non-sensitive bank fixture, persist and read back verified metadata, organize and reload, prove expired URL rejection, invalid file failure, cross-user denial, duplicate finalize safety, and an attributable audit record. |
| 2        | **Manual review and one durable extraction job.** Add confirmation and state transitions. Start with one bank’s text PDF and a bounded retry/idempotency policy.                                                             | Source-linked extracted rows, repeatable fixtures, cancellation/restart tests, recorded progress. Confirming twice produces one logical job.                                                                                                                                            |
| 3        | **Financial persistence and reconciliation.** Persist statement, account and transaction data with source evidence and exact currency amounts. Give users a discrepancy review screen.                                       | Fixture assertions for opening/closing balances, totals, duplicates, dates, and provenance. Reject or flag unreconciled imports without losing the source.                                                                                                                              |
| 4        | **Format coverage, notifications and reporting.** Add Excel and CSV one at a time. Connect persistent notifications and owner-scoped search/reporting to reliable stored facts.                                              | Format fixture suites, cross-process job and notification verification, and query/UI tests with multiple owners and currencies.                                                                                                                                                         |
| 5        | **Local AI assistance and MCP.** Add suggestions, embeddings/search, and limited authorized MCP operations after the owned document and processing workflow is stable.                                                       | Local inference and retrieval verified on fixtures, suggestions require human confirmation, and MCP scope and ownership denial tests with recorded outcomes.                                                                                                                            |

The first deliverable reduces the largest uncertainty: whether one signed-in user can safely move an actual statement from browser selection to a durable library entry. It establishes the inputs for later processing and provides the first meaningful product acceptance test.
