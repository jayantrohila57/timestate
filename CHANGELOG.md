# Changelog

See the [versioning guide](docs/versioning.md) for how to record changes and tag a version.

## Unreleased

## 0.41.0-alpha.30 - 2026-12-31

### Fixed

- Pin patched Vercel queue minimatch and Vercel Functions optional WebSocket transitive dependencies to remediate current production audit advisories.

## 0.41.0-alpha.29 - 2026-12-31

### Changed

- Refine file imports, automatic display names, resource layout, compact filters, pagination, shared detail sheets, category and tag management, Field Kit controls, command search, and responsive settings.
- Add the owner-scoped categorized Activity feed and annual heat map, safe audit metadata, and prospective MCP invocation recording without exposing arguments or results.
- Add an authenticated, database-backed finance catalog with six existing domains, 23 seeded categories, compatible legacy links, dynamic child pages, and approved renderer keys.
- Correlate structured logs and traces across API and document jobs; retain controlled observability settings.

Migration: apply additive migrations 0024 and 0025 through the existing tracked migration runner. Do not overwrite owner data.

## 0.41.0-alpha.28 - 2026-12-29

### Changed

- Owner-scoped verified SHA-256 and byte-size deduplication; reuse completed document classification and indexes without duplicating storage.
- Distributed provider/model pacing, durable rate-limit retries and explicit rejected-request accounting; optional Upstash rate-limiter adapter with Neon-backed admission and usage ledger.
- Safely extract legacy XLS and convert bounded TIFF, BMP and GIF variants to images for OCR, preserving explicit review for unsupported variants.
- Separate terminal-result notification inbox and header bell from persisted notification preferences; preserve hidden internal workflow events and historic read state.
- Increase shared UI readability and improve AI settings, usage dashboards and compact expandable uploader activity. Collapse successful items and retain unresolved details.

## 0.41.0-alpha.27 - 2026-12-29

### Changed

- Reduce the enforced per-owner storage entitlement to decimal 512 MB for the hosted alpha. Existing files remain untouched; quota descriptions and API examples reflect the entitlement.

## 0.41.0-alpha.26 - 2026-12-29

### Fixed

- Resolve PDF canvas capabilities from the traced workspace dependency for metadata and OCR rendering; record bounded parser failure codes without exception contents.

## 0.41.0-alpha.25 - 2026-12-29

### Fixed

- Preserve the compiled jobs workspace modules in Vercel packaging so the isolated metadata and extraction Worker files resolve correctly. Explicitly trace the PDF.js fake worker and enforce parser assets in the deployment output check.

## 0.41.0-alpha.24 - 2026-12-29

### Fixed

- Adapt native Vercel Node queue callbacks to the SDK’s Web Request interface, preserving CloudEvent headers and bytes. Re-dispatch stale unclaimed owner imports on polling with a cooldown and existing delivery fences.

## 0.41.0-alpha.23 - 2026-12-29

### Changed

- Deploy the Vite frontend and Fastify backend to separate Vercel projects. Proxy same-origin API requests to `api.timestate.in`; retain the private Queue consumer and backend-only credentials.

## 0.41.0-alpha.22 - 2026-12-29

### Fixed

- Export a native Node request handler for the Vercel Fastify service instead of opening an application listener inside the hosted function; preserve local listener startup.

## 0.41.0-alpha.21 - 2026-12-29

### Fixed

- Explicitly package the private jobs service as a Node function with the queue trigger rather than static output. Route the compiled API bootstrap into the Vercel-specific Fastify entrypoint when hosted.

### Changed

- Publish the verified Resend-provided privacy contact and describe alpha retention limitations.

## 0.41.0-alpha.20 - 2026-12-29

### Fixed

- Supply the framework-neutral private jobs service with the required empty static output (robots exclusion only), keeping its Queue function isolated from web ingress.

## 0.41.0-alpha.19 - 2026-12-29

### Security

- Gate hosted fictional-data testing to the verified approved account, suppress magic-link delivery to any other address, and disclose alpha-only use and current retention limitations.

## 0.41.0-alpha.18 - 2026-12-29

### Fixed

- Exclude local incremental TypeScript compiler metadata from Vercel source uploads to ensure declarations are emitted in clean builds.

## 0.41.0-alpha.17 - 2026-12-29

### Fixed

- Install Git hooks only in Git working trees, allowing Vercel exported-source builds to install dependencies without weakening local hooks.

## 0.41.0-alpha.16 - 2026-12-29

### Security

- Allow standard-retention Gateway inference only for server-verified exact bytes of the 460 original fictional QA fixtures, with a separate explicit enable flag. Arbitrary documents, modified fixtures, search and other prompts remain subject to production privacy-protected routing.

## 0.41.0-alpha.15 - 2026-12-29

### Security

- Add a production release gate: reject foreign browser mutation origins, disable API caching, suppress raw exception details and sensitive logging fields, and persist Better Auth rate limits in PostgreSQL.
- Exclude local secrets, mailbox, mock corpus and deployment metadata from uploads and Git.
- Add a public data-handling notice, with no representation that permanent account erasure is implemented. Set security headers and a Web-only Content Security Policy with exact inline script hashes checked in CI.
- Patch vulnerable transitive esbuild and minimatch dependencies. Require zero-retention and no-prompt-training routing for all production Gateway inference with no less-private fallback.

### Migration

- Apply additive 0022 rate-limit table locally. Apply 0020, 0021 and 0022 to both Neon branches before deployment.

## 0.41.0-alpha.14 - 2026-12-29

### Added

- Complete browser-persisted appearance and regional display preferences, owner-scoped notification management, filterable activity history and daily heatmap.
- Add cancellable account-deletion requests with recent-session and typed confirmation requirements. Permanent erasure is not implemented; no account was deleted.
- Align Settings page headers, panel treatments, spacing, responsive dialog and remove the duplicate device-authorization placeholder on the session page.
- Verify local MCP read-only authorization, PKCE and safe tool discovery; retain strict loopback and origin checks.

### Migration

- Apply additive migration 0021 locally for account-deletion requests. Apply 0020 and 0021 to both Neon branches before deployment.

## 0.41.0-alpha.13 - 2026-12-29

### Added

- Widen the Settings dialog to a responsive 68-rem maximum and introduce dedicated MCP overview and authorized-applications pages. Personal sessions, sign-in availability, connected accounts, browser access, and Privacy & Data use compact status panels backed by authenticated account data.
- Add explicit verified Google/GitHub linking and protected unlink actions, preserving the final usable provider; disable implicit OAuth account linking. Maintain the existing owner-scoped current browser session guard and authorized session revocation actions.
- Add MCP overview and owner-scoped, transactional consent/token revocation, including verification that previously issued MCP credentials lose access after consent removal. MCP remains local-only.
- Provide explicit account-details JSON export from an owner-scoped no-store endpoint; exclude tokens, credentials and uploaded financial documents. Physical trusted-device registration, full financial data export, and published legal-policy acceptance remain separate capabilities not represented as implemented.

### Migration

- Apply additive migration 0020 for unique `(provider_id, account_id)` OAuth identity. Local duplicate count was zero; local index verified. Apply on the isolated Neon branches before deploying this version; no account records were transferred or removed.

## 0.41.0-alpha.12 - 2026-12-29

### Added

- Provision dedicated private Vercel Blob production storage with project-scoped OIDC; integrate an immutable, bounded, owner-authorized storage adapter while preserving local MinIO.
- Integrate Vercel Queues and a private queue-triggered Function for import processing; preserve database state, retries, leases, idempotence and the local pg-boss worker.
- Prepare three Vercel Services with same-origin Web/API ingress, private jobs, Singapore region and explicit cloud-provider validation. Add authenticated binary streaming for large file downloads and preserve chunked upload compatibility.
- Add focused Blob, queue, private downloads and cloud configuration regressions. No deployment, private-data migration, or billing change.

## 0.41.0-alpha.11 - 2026-12-29

### Added

- Replace password-based Web sign-in and registration with Google and GitHub OAuth and one-use email magic links; securely bridge native callbacks, verify account linking, and deliver production mail through Resend. Legacy password routes are disabled outside explicitly synthetic tests.
- Prepare separate cloud database connections and direct migrations/pg-boss configuration. Both Neon development and production branches have identical verified schemas, without copying any financial data.
- Configure the explicit production Gateway-first AI policy and block unpaid direct Gemini use for private documents until approved data-safe terms are in place.
- Add passwordless security regressions, real local Chrome social-login verification and a disabled-by-default local-only mailbox for synthetic tests. Store all real provider keys and database connection strings in ignored owner-only environment files.

## 0.41.0-alpha.10 - 2026-12-29

### Added

- Complete the resumable uploader, persistent Done dismissal, upload summary, document workflow journal, storage and AI usage settings.
- Introduce the shared provider module with scoped encrypted credentials, per-purpose model selection, AI SDK integration and real provider/model/module token reporting in usage and activity views.
- Add bounded XLSX extraction, selected-provider OCR for scanned and mixed PDFs and supported images, embeddings, evidence-gated categorization and protected category folder assignment.
- Add synthetic regression fixtures and end-to-end verification of digital PDFs, Excel, scans and images. Keep the larger local mock-data corpus outside Git.

### Migration

- Apply additive Drizzle migrations through 0019. Set a protected `AI_CREDENTIAL_ENCRYPTION_KEY` for account key storage; no existing data is dropped.

## 0.41.0-alpha.9 - 2026-12-29

### Changed

- Consolidate Account and Settings into one authenticated, square inset dialog with actor-scoped Zustand state and 14 modal destinations. Combine appearance and regional preferences, Profile/Overview, and Privacy & Data into compact inline sections, move Notifications and Storage into their intended groups, and retain a separate honest Account Deletion scaffold with no destructive action.
- Introduce shared public and authenticated Legal & Support dialogs with six typed destinations and localized, honest coming-soon states. No legal text, consent, support submission or provider integration is introduced.
- Polish direct Settings page headers, profile and password forms, session rows, account activity timeline, notifications, empty states, and independently vertical-scrolling dialog panels. Keep real owner-scoped queries and mutations intact.

### Removed

- Retire 33 former Account, Settings, Library Storage/Activity, Privacy and Help canonical Web route templates, their route files and obsolete compatibility aliases. The Library and Import History remain; account Activity and Storage move to Settings. There are no redirects to the removed pages.
- Remove user-facing Permissions settings only; role management, authorization enforcement, existing API contracts, migrations and records remain untouched.

## 0.41.0-alpha.8 - 2026-12-28

### Changed

- Refine the shared public Web layout into an inset, full-height two-column surface with a transparent borderless header, static left hero and footer, and a 360px centered routed form/CTA area. Reuse the Explorer sidebar color token on the right.
- Refine sign-in and sign-up Form Kit composition: concise descriptions, full-width primary submission, stacked outline Google/GitHub placeholder actions using locally bundled official brand marks and informative COSS toasts. No OAuth provider is configured or invoked.
- Add localized financial-record highlights, a pending terms/privacy notice, HTTPS-only connection assurance and a dynamic copyright line.

## 0.41.0-alpha.7 - 2026-12-28

### Changed

- Introduce a minimal public Web landing using the shared shell and Get Started action; signed-in visitors go directly to Overview.
- Consolidate all browser routes into Web: public Sign In/Sign Up, Account and Security, Settings with Appearance and Language & Region, and Legal & Privacy with Privacy & Data and Help & Support. The standalone Auth SPA and its browser origin, gateway upstream, configuration and package are retired. Old Auth browser paths return HTTP 410, with no redirects.
- Match protected return paths against explicit canonical registry templates and published Web aliases; reject unknown paths and retired application origins. Use distinct public/protected view-transition surfaces so authentication forms do not shrink into the application canvas.

### Preserved

- Better Auth, session cookies, password/profile/session management, authorization, audit, role/user management, API endpoints, existing database schema/data and reusable UI modules. Existing Web resource and financial routes are unchanged.

## 0.41.0-alpha.6 - 2026-12-28

### Changed

- Retire the standalone Worker browser-independent host, env parser and Compose worker profile. The API now starts the existing reusable pg-boss probe consumer before serving HTTP and drains HTTP/queue before closing shared resources. Queue registration is bounded to a one-job batch and one local consumer.

### Preserved

- Existing queue, probe schema and handler, retries, result records, storage, database, logging and administration APIs. No document processing or upload engine was introduced and no schema/data was deleted.

## 0.41.0-alpha.5 - 2026-12-28

### Removed

- Retire the standalone Console browser application and its build, registry, navigation, locale strings, browser origin and gateway proxy integration. Old Console browser URLs now return HTTP 410 rather than forwarding into Web.

### Preserved

- User, role, session and administrative management APIs, action and permission enforcement, audit, reusable domain management components, all database schema and migrations, and existing data. Web and Auth remain separate SPAs.

## 0.41.0-alpha.4 - 2026-12-28

### Fixed

- Breadcrumb parent popovers open on click rather than hover; actual parent destinations and nested links remain accessible, and Auth account descendants use the localized Account ancestor while the root page keeps Overview.
- The lazy Uploader Layout paints the initial native sheet closed before opening, restoring consistent cold first-click and warm open motion without changing the host geometry, minimized state or 420 ms morph.

## 0.41.0-alpha.3 - 2026-12-28

### Changed

- Unify tab, breadcrumb and sidebar active navigation around the committed route. Shared section tabs retain the 350 ms native underline transition; sidebar active highlights change atomically without overlapping old and new entries.
- Collapsed rail uses square solid-primary selected items, click-triggered child-route popovers, COSS leaf tooltips, decorative group separators, a dedicated reversible edge control and a correctly sized square Upload button. Expanded accordion state is preserved.
- Shared account menu shows the actual owner-scoped name and email; theme/account popovers have softer opening/closing motion. Move the shared COSS toast provider to top-center and add restrained theme-aware brand shadows.

## 0.41.0-alpha.2 - 2026-12-28

### Added

- Reusable lazy Uploader Layout with scoped Zustand visibility, native inset sheet, explicit minimize/restore, readable square card and synchronized backdrop/surface animation. Real upload processing remains deferred.
- Auth account navigation follows six grouped sections with 25 accessible leaf/detail destinations, functional profile, password, sessions, notifications, appearance and read-only locale values; unsupported workflows remain honest scaffolds.

### Changed

- Reuse the pinned-active sidebar accordion across Web Finance and Auth; exact section-family constraints preserve shared tab headers during sibling transitions.
- Rename the existing Resources History route to Import History without changing its URL or introducing an import listing.
- Synchronize breadcrumb snapshots with committed route matches and canonicalize legacy locale-prefixed Console history URLs through the local gateway; preserve safe return destinations.

## 0.41.0-alpha.1 - 2026-12-28

### Added

- Six Finance domain sections and 23 category routes with localizable URL-backed tabs, active-domain-pinned sidebar accordion, and honest illustrated setup states.
- Masters navigation with one Institutions scaffold; types and branches remain contextual concepts. No financial records, institution data, or related APIs are added.
- Shared Alpha sidebar badge and top-level lazy Upload sheet access with inset motion.
- Auth personal profile, security/session management, appearance, personal activity and notifications with owner-scoped authenticated operations.
- Console dashboard, user/role/session management and audit/health pages with existing admin authorization, module-owned presentation and live session counts.

### Changed

- Compact global header, outlined navigation and growing breadcrumb bar, safe Back/Forward controls, child hover cards and keyboard/touch navigation, independent sidebar scrolling, animated group disclosures, and consistent compact typography.
- Dark sidebar surface and theme-consistent header accents; no underlying Library data changes.
- Sibling section tabs capture only their child outlet for native view transitions; shared section title/description/tab navigation remain static.
- Repository SemVer validation accepts prerelease identifiers and checks the full version against the changelog.

## 0.40.0 - 2026-12-28

### Added

- Reusable COSS Explorer Kit with Icons, List and Columns views, owner-scoped folder/file listings, direct-child counts, editable address, navigation history, searchable dropdown, sort and protected creation flow.
- URL-backed folder and group disclosures, compact collapsed explorer rail, inset maximize transition, localized empty/error illustrations, and shared segmented loading indicators.
- Six default protected Library root folders per owner, with unique stable system identifiers and idempotent provisioning.

### Changed

- File and folder APIs remain owner-scoped; folder names cannot be changed, while file rename and ordinary folder move/delete constraints remain separate. Bin is a Library Explorer perspective scaffold, not a working trash listing; the legacy Bin URL redirects to it. Products remains a scaffold pending business-domain data.
- Folder creation uses an anchored Form Kit popover and existing mutation feedback. Search does not replace the current viewer. Tree states keep compact fixed rows.

### Migration

- Apply migration 0009 to introduce protected root keys and seed missing defaults. Existing matching folders are adopted only when unambiguous; other existing data is preserved. No financial records, personal files, local credentials or certificates are included.

## 0.39.0 - 2026-12-28

### Added

- Separate browser-only Auth SPA, protected Web and Console route trees, localized shared COSS/Mira inset shell, reusable Font, Shell, Breadcrumbs, Actions, Form and minimal Field Kit components, and URL-backed navigation metadata with scoped count/badge presentation.
- Canonical Library routes and section tabs, blank protected page scaffolds, a single lazily mounted inset upload sheet scaffold, native startup/loading views and shared content-only 350ms page transitions with reduced-motion fallback.
- Optional isolated loopback Nginx gateway for Web, Auth, Console and browser API; dedicated HTTP/TLS host, exact origin checks, HTTP/2 and upstream connection reuse. The original direct loopback MCP OAuth resource remains unchanged.
- Auth sign-in/registration use verified Form Kit layouts, Text and Password fields with local confirmation, localized errors, one COSS mutation-toast lifecycle, and safe Web Overview or trusted return destinations.

### Changed

- Domain-specific statistics now live with their owning modules; Library REST/RPC namespace is canonical, with compatibility aliases for earlier API paths. Preserve existing databases, MCP tools and permission boundaries.
- Shared client JSON oRPC transport uses a configurable 500ms minimum presentation duration without delaying the network or streams. Cross-app theme preference is host-scoped and initialized before route rendering.
- Biome import-spacing plugin, editor schema fixes, shared COSS controls and accessible route boundaries; keep local-only certificate material and private credentials outside the repository.

### Migration

- Browser developers may use standalone direct ports or explicit `VITE_GATEWAY_ORIGIN`/`TIMESTATE_GATEWAY_ORIGIN` for the dedicated local gateway. See [local services](docs/local-services.md) for trusted local TLS and rollback; certificate keys are not included. Console/Worker remain optional native services. Earlier Library paths redirect to the canonical namespace. No database migration is required for this release.

## 0.38.0 - 2026-12-28

### Added

- Named typed React Query hooks and imperative callers for all 67 documented infrastructure API operations, plus resumable notification stream subscription and the staged upload workflow.
- Shared Query Kit cache scoping, mutation feedback, domain invalidation, safe optimistic updates with rollback, and reusable browser components for existing workspace and authentication routes.

### Changed

- Domain query and mutation contracts live in separate folders; server query/mutation procedure declarations are separate from composition-only routers, with existing wire contracts preserved.
- Configure Biome import groups, spacing, and readability warnings for nested ternaries, nested callbacks, cognitive complexity and simplified logic. No new UI library or business module.

## 0.37.0 - 2026-12-28

### Added

- Independent infrastructure domains for files, folders, durable staged uploads, metadata inspection, categories, tags, activity, audit, notifications, ten statistics views, users, roles, and sessions. Authentication API owns its own domain while shared Better Auth remains a feature.
- Owner-scoped data, checksum verification, bounded metadata inspection, audited administrator mutations, session revocation, and scoped notification SSE.
- 62 local MCP tools using existing domain handlers, typed schemas, role-filtered discovery and Better Auth authorization code PKCE with explicit consent, resource-bound short-lived JWTs, and live session/client/consent checks.
- Shared browser-only typed query/mutation foundation and minimal authenticated file workspace, using existing React Query and oRPC transport.

### Changed

- Remove the former active sample business module and its obsolete documentation, without deleting stored database records or historical migration files. Infrastructure is the active product scope.
- All API envelopes have contextual nonempty messages; OpenAPI has validated response and request examples. Fix cross-compiler Promise envelope inference.

### Migration

- Apply the additive Timestate Drizzle migrations before starting the new API. For MCP bearer clients, explicitly register a local native client and complete the consent/PKCE flow; anonymous requests receive an OAuth challenge. No public dynamic registration.

## 0.36.0 - 2026-12-07

### Added

- `@timestate/timestate-console`: operator admin SPA (Vite, port **4007**) — sign-in, admin-gated dashboard shell — [Console app](docs/console-app.md).
- `@timestate/packages-config`: `TIMESTATE_CONSOLE_ORIGIN`, `parseConsoleClientEnv`, `timestateApiBrowserOrigins` for multi-SPA CORS and Better Auth.

### Changed

- Rename app package `@timestate/web` → `@timestate/timestate-web` and folder `src/apps/web` → `src/apps/timestate-web`; config export `@timestate/packages-config/timestate-web` — [Web app](docs/web-app.md).
- Rename app package `@timestate/worker` → `@timestate/timestate-worker` and folder `src/apps/worker` → `src/apps/timestate-worker`; config export `@timestate/packages-config/timestate-worker` — [Worker app](docs/worker.md).
- Compose **timestate-api**: default `BETTER_AUTH_SECRET` and `TIMESTATE_WEB_ORIGIN` for local profile `api` — [Compose apps](docs/compose-apps.md).

## 0.35.0 - 2026-12-07

### Added

- `@timestate/module-bank`: create/list RPC, actions, events, Postgres schema — [Bank domain](docs/bank.md).
- `@timestate/timestate-api`: production `appRouter` with bank, action catalog, audit, events, MCP on `/api/mcp` — [Integration](docs/integration.md), [Timestate API](docs/timestate-api.md).
- `@timestate/timestate-web`: Better Auth routes, bank list/create via `timestateRpcCall`, optional dev bank fixture — [Web app](docs/web-app.md).
- `@timestate/worker` and Compose **timestate-worker** profile — [Worker app](docs/worker.md), [Compose apps](docs/compose-apps.md).
- `@timestate/feature-queue-jobs`: pg-boss probe job and integration tests — [Queue](docs/queue.md).
- `@timestate/module-private-files`, `@timestate/module-mcp/fixture`, `@timestate/module-wiring-fixture` (harnesses; production deferred where noted in integration doc).
- `@timestate/packages-utils`, `ERROR_CODES`, domain-split Drizzle files, migration `0003_dear_black_cat.sql` (bank, audit, app_meta, queue probe).
- `@timestate/packages-fastify` browser CORS; `@timestate/packages-mcp` `registerMcpOnFastify`.
- Cursor agent guardrails (`.cursor/rules/timestate-*.mdc`) and expanded docs index — [Libraries](docs/libraries.md).

### Changed

- `src/feature/*`: role subfolders (`api/`, `core/`, `schema/`, `types/`, …); intl messages under `feature/intl/src/core/messages/`.
- API env: `TIMESTATE_WEB_ORIGIN` for CORS and Better Auth trusted origins — [Environment](docs/environment.md).

### Migration

- Apply Postgres: `pnpm --filter @timestate/packages-db db:migrate` before running API/worker against an existing database volume.

## 0.34.0 - 2026-12-06

### Added

- `@timestate/timestate-web`: **use-intl** and TanStack Router locale paths (`/$locale`); `/` redirects to default `en-IN` — [Internationalization](docs/i18n.md), [Web app](docs/web-app.md).
- `@timestate/feature-intl`: `displayPreferencesSchema`, `buildIntlConfigForPreferences`, `buildUseIntlProviderProps` (use-intl bridge), HTTP `resolveDisplayPreferencesFromHeaders`, `createRequestIntl`, and `localizeErrorMessage` for API envelope copy.
- `@timestate/packages-rpc`: `TimestateRpcContext.display` and `localizeError`; `unauthorizedResponse(context)` uses request locale when present.
- `compose-smoke-i18n-deploy.sh` for deployed web locale + API header smoke checks.

### Changed

- `@timestate/feature-api-host`: `createRpcContext` wires `createRequestIntl` from request headers.
- `@timestate/feature-permissions`: `forbiddenResponse(context)` can localize `FORBIDDEN` message.
- [Errors](docs/errors.md), [i18n](docs/i18n.md): document `Timestate-Locale` and related display headers on API calls.

## 0.33.0 - 2026-12-06

### Added

- `@timestate/timestate-web`: Vite SPA (React 19, TanStack Router + Query, Tailwind v4) on port **4000** — [Web app](docs/web-app.md).
- `@timestate/packages-config`: `parseWebClientEnv` and `@timestate/packages-config/timestate-web` for browser-safe client env.
- Compose **`timestate-web`** (profile `web`, nginx on **:4000**) and `compose-verify-timestate-web.sh` — [App containers](docs/compose-apps.md).

## 0.32.0 - 2026-12-06

### Added

- `@timestate/packages-rpc`: `registerRestOnFastify`, `restRoute`, OpenAPI 3.1 at `/api/rest/openapi.json`, Scalar reference at `/api/rest/docs` — [Timestate API](docs/timestate-api.md).
- `@timestate/packages-errors`: `getRpcInputShape` for REST/OpenAPI request body schemas from `rpcProcedureInput`.
- `@timestate/feature-auth` and `@timestate/module-health`: opt-in REST routes for auth and health procedures (HTTP status from `error.code`).
- `@timestate/feature-auth`: `auth.signUp` / `signIn` / `session` / `signOut` oRPC router (Better Auth cookies via `ResponseHeadersHandlerPlugin`) — [Auth](docs/auth.md).
- Compose **`timestate-api`** (profile `api`, `:4001`, Dockerfile + health RPC probe) — [Timestate API](docs/timestate-api.md), [App containers](docs/compose-apps.md).
- `@timestate/packages-config`: `defineAppEnv`, `timestateApiEnv` — one Zod schema + typed loader per app under `src/apps/`.
- `@timestate/packages-fastify`: `createFastifyServer`, `listenFastify` — [Fastify](docs/fastify.md).
- `@timestate/packages-rpc`: `registerRpcOnFastify` — mount any `appRouter` on Fastify at `/api/rpc`.
- `@timestate/feature-api-host`: `getApiHostRuntime`, `createRpcContext` — wired Timestate API deps and auth-aware RPC context.
- `@timestate/timestate-api`: thin Fastify host (`appRouter` → `module/health`) — [Timestate API](docs/timestate-api.md).

### Changed

- `@timestate/timestate-api`: mounts `/api/rest` beside `/api/rpc`; Scalar intro documents envelope and session cookies — [Timestate API](docs/timestate-api.md).
- `@timestate/timestate-api`: `createAppRouter` mounts `auth` + `health`; production requires explicit `BETTER_AUTH_SECRET` — [Auth](docs/auth.md).
- `@timestate/timestate-api`: drops in-app `runtime/`, `rpc.context`, and `rpc.plugin`; composes `feature/api-host` + `packages/fastify` + `packages/rpc`.

## 0.31.0 - 2026-12-06

### Removed

- `@timestate/timestate-web` and `@timestate/worker` app packages; Compose `timestate-web` / `timestate-worker` services and web smoke scripts. Add new hosts under `src/apps/` — [Apps](docs/apps.md), [App containers](docs/compose-apps.md).
- `@timestate/feature-auth`: Better Auth `nextCookies` plugin and `enableNextCookies` — framework-neutral HTTP only.

### Changed

- `@timestate/feature-intl`: `buildNextIntlRequestConfig` → `buildIntlConfig`, `NextIntlRequestPayload` → `IntlConfig`; docs target **use-intl** for React — [Internationalization](docs/i18n.md).
- Compose stack is infra-only (Postgres, MinIO, Ollama, backup); restore/verify scripts no longer start web or worker.

## 0.30.0 - 2026-12-06

### Added

- `@timestate/packages-mcp`: oRPC → MCP registrar, procedure allowlist filter — [MCP](docs/mcp.md).
- `@timestate/timestate-web`: **`GET/POST/DELETE /api/mcp`**, `appActionRegistry`, inbound tool exposure via action `mcp.enabled`.
- Action registry: optional `mcp` metadata; `collectMcpAllowedProcedurePaths` / `defaultRpcPathForAction`.
- `src/infra/scripts/compose-verify-web-mcp.sh` and web `mcp.e2e.test.ts` (Docker :4001).
- `health.session.whoami` MCP tool meta (`session_whoami`).

### Changed

- **oRPC** packages → `2.0.0-beta.55` (`@orpc/mcp`, `@orpc/zod`, `@orpc/json-schema`); `authenticatedProcedure` middleware uses `done({ output })`; browser `RPCLink` uses `url` + `origin`.
- [Actions](docs/actions.md), [oRPC](docs/rpc.md), [Web app](docs/web-app.md) — MCP cross-links.

## 0.29.0 - 2026-12-06

### Added

- `@timestate/timestate-web`: sign-up UI at `/[lang]/auth/sign-up`, home links, i18n auth copy — [Auth](docs/auth.md).
- `health.session.whoami` RPC smoke for `resolveRpcUser` / session cookies.
- `src/infra/scripts/compose-verify-web-auth.sh` — Docker Better Auth + session flow (get-session, RSC home, whoami, sign-out).
- `@timestate/feature-auth`: `resolveRpcUser` unit tests.

### Changed

- Web Compose: `HOSTNAME=0.0.0.0` so Next standalone healthchecks and published port work in-container.
- `services/web/.env.example`: documented local `BETTER_AUTH_*` defaults for host browser testing.
- [Compose apps](docs/compose-apps.md) — auth verify script and sign-up URLs.

## 0.28.0 - 2026-12-06

### Added

- `@timestate/timestate-web`: **Better Auth** on Next.js — `core/auth/` (handler, react client, RSC session), sign-in UI at `/[lang]/auth/sign-in`, `nextCookies` on bootstrap — [Auth](docs/auth.md).

### Changed

- `@timestate/packages-db`: Better Auth Drizzle schema includes **Admin** plugin fields (`role`, `banned`, `impersonatedBy`, …).
- Repo **Node** pin: `.nvmrc` / `.node-version` → **26** (matches `engines` and Docker).
- `src/apps/timestate-web/.env.example`: documented local `BETTER_AUTH_*` defaults.

## 0.27.0 - 2026-12-06

### Added

- `@timestate/timestate-web`: oRPC **handler**, typed **browser** (`getRpcClient`) and **RSC** (`getServerRpcClient`) clients, `@orpc/client` — [oRPC](docs/rpc.md).

### Changed

- `/api/rpc` Route Handler re-exports `core/rpc/handler` with `runtime: nodejs` and full HTTP methods.

## 0.26.0 - 2026-12-06

### Added

- `@timestate/timestate-web`: **next-intl** locale routing under `app/(root)/[lang]/`, Next.js 16 **proxy**, `core/intl/`, and locale switcher — [Internationalization](docs/i18n.md).

### Changed

- Web load-balancer probe: **`GET /api/health`** (was `GET /health` on web). Worker **`GET /health`** unchanged — [Web app](docs/web-app.md), [Compose apps](docs/compose-apps.md).
- `@timestate/feature-intl`: `Common.languageSwitcher` in all locale message catalogs.

### Migration

- Point web healthchecks and scripts at `http://<host>:4001/api/health`. Rebuild the web Compose image after pulling.

## 0.25.0 - 2026-12-06

### Changed

- `@timestate/timestate-web`: **Next.js 16** App Router replaces the standalone Node `http` server. One process serves the UI, `GET /health`, `/api/auth/*`, and `/api/rpc`. Docker image runs Next standalone (`node src/apps/timestate-web/server.js`) — [Web app](docs/web-app.md).
- Web source layout: `src/core/` (env, runtime deps, oRPC), `src/shared/` (app-local helpers), thin `src/app/` routes.

### Migration

- Local dev: `pnpm --filter @timestate/timestate-web dev` (default port **4001**). Do not use `node src/apps/timestate-web/dist/index.js`.
- Remove any stale `src/apps/timestate-web/dist/` from old `tsc` builds.

## 0.24.0 - 2026-12-06

### Added

- `@timestate/packages-files`: magic-byte detection, MIME/extension, filename sanitization, size formatting, metadata, validation, byte conversion — [Files](docs/files.md). Stream helpers on `@timestate/packages/files/node` and `/browser`. No storage or upload/download.

## 0.23.0 - 2026-12-06

### Added

- `@timestate/feature-intl`: shared locales (`en-IN`, `en-US`, `ur-IN`, `hi-IN`), message catalogs, regional profiles (time zone, currency), and next-intl-ready `buildNextIntlRequestConfig` — [Internationalization](docs/i18n.md). Next.js app and `next-intl` npm package deferred.

## 0.22.0 - 2026-12-06

### Added

- `@timestate/packages-time`: ISO parse/format, UTC clock (injectable for tests), IANA zones, compare helpers, Zod schemas — [Time](docs/time.md). Luxon encapsulated behind the package API.

## 0.21.0 - 2026-12-06

### Added

- `@timestate/packages-crypto`: SHA-256 checksums (incremental `createSha256`), HMAC-SHA256, secure tokens, timing-safe compare — [Crypto](docs/crypto.md). Hashing via `@noble/hashes` (encapsulated); encryption deferred until `@noble/ciphers`.

## 0.20.0 - 2026-12-06

### Added

- `@timestate/feature-auth`: Better Auth wrapper (Admin plugin, `/api/auth/*`, `resolveRpcUser` with roles) — [Auth](docs/auth.md).
- Postgres Better Auth tables and `audit_log` migration `0001_cheerful_young_avengers.sql`; Admin columns in `0002_flat_mariko_yashida.sql`.
- oRPC `authenticatedProcedure` / `protectedProcedure` (envelope `UNAUTHORIZED` when no session).
- Web: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`; async RPC context with session user.

### Changed

- `RpcUser` includes `roles` (aligned with [Permissions](docs/permissions.md) `PermissionSubject`).
- Web Compose `Dockerfile`: `pnpm --filter @timestate/timestate-web... build` so auth and dependency features compile in the image.
- [Libraries](docs/libraries.md), [oRPC](docs/rpc.md), [Web app](docs/web-app.md): auth integration docs.

### Migration

- Add `BETTER_AUTH_SECRET` (32+ chars) and `BETTER_AUTH_URL` to Web env (see `src/apps/timestate-web/.env.example`).
- `pnpm --filter @timestate/packages-db db:migrate` after upgrading (replaces removed `0001_audit_log.sql` if you never applied it; fresh DBs apply `0000`–`0002`).

## 0.19.0 - 2026-12-05

### Changed

- **Breaking:** Cross-cutting libraries live under `src/feature/*` with imports `@timestate/feature/{actions,permissions,events,audit,realtime}` (workspace `@timestate/feature-*`). They are no longer on `@timestate/packages/*`.
- [Libraries](docs/libraries.md) and [Workspace](docs/workspace.md): layer rules (`packages` = integrations; `features` = shared non-business logic; `modules` = business; import direction and exceptions).

### Migration

- Replace `@timestate/packages/actions` → `@timestate/feature/actions` (and the same pattern for permissions, events, audit, realtime).
- Depend on `@timestate/feature` umbrella or the specific `@timestate/feature-*` workspace in `package.json`.

## 0.18.0 - 2026-12-05

### Added

- `@timestate/packages-actions`: central action registry (`verb.resource`) — [Actions](docs/actions.md).
- `@timestate/packages-permissions`: role-based authorization policy — [Permissions](docs/permissions.md).
- `@timestate/packages-events`: domain event catalog and in-process bus — [Events](docs/events.md).
- `@timestate/packages-audit`: auditable action log (memory + Drizzle) — [Audit](docs/audit.md).
- `@timestate/packages-realtime`: event bus → in-process notification hub — [Realtime](docs/realtime.md).
- Postgres `audit_log` table and migration `0001_audit_log.sql`.

### Changed

- [Errors](docs/errors.md): document `FORBIDDEN` via `forbiddenResponse()`.
- [Libraries](docs/libraries.md): package layout notes for actions, permissions, events, audit, realtime.

## 0.17.1 - 2026-12-05

### Added

- Web HTTP **E2E** for health RPC envelopes (`src/apps/timestate-web/src/rpc.e2e.test.ts`) — [Web app](docs/web-app.md).

### Changed

- Compose **web** and **worker** Dockerfiles build `@timestate/packages-errors` before `@timestate/packages-db`.

## 0.17.0 - 2026-12-05

### Added

- `@timestate/packages-errors`: `Result`, `TimestateResponse` envelope (`success` / `failed` / `error`), `rpcProcedureInput`, validation helpers — [Errors](docs/errors.md).
- RPC `runEnvelope`, `readRpcRequestHeaders`; HTTP headers on `TimestateRpcContext` only (not client input).

### Changed

- **Breaking:** `/api/rpc` request–response shape: client input `{ query, params, body }`; output `{ status, message, data, error }`. Health procedures return the envelope (not bare `{ ok: true }`).
- `module/health`: route → controller → **service** → repository; pings use `Result` (no throw).
- Package health helpers (`db`, `storage`, `queue`, `ollama`) return `Result<void>`; worker health uses them.
- Web RPC context built per request with normalized HTTP headers.

## 0.16.1 - 2026-12-05

### Changed

- Web and worker: consistent Pino request logging; fatal startup via bootstrap logger (no `console.*` on entrypoints). [Logger](docs/logger.md) documents app logging conventions.

## 0.16.0 - 2026-12-05

### Added

- Compose **backup/DR**: `timestate-backup` service ([`compose/services/backup/`](src/infra/compose/services/backup/)), host operators [`src/infra/scripts/compose-*.sh`](src/infra/scripts/), archives under [`src/infra/data/backups/`](src/infra/data/) — [Backups](docs/backups.md).
- Optional Compose profile **`autoheal`** ([`services/autoheal/`](src/infra/compose/services/autoheal/)); `com.timestate.autoheal=true` on stack services.
- Healthchecks on **web** and **worker** (`GET /health`); worker waits for healthy MinIO.
- [`scripts/AGENTS.md`](scripts/AGENTS.md), [`src/infra/scripts/AGENTS.md`](src/infra/scripts/AGENTS.md), [`src/infra/data/AGENTS.md`](src/infra/data/AGENTS.md).

### Changed

- Repo scripts renamed with **`repo-`** prefix (`repo-ci.sh`, `repo-new-package.sh`, `repo-check-version.mjs`); `pnpm verify` / `new:package` updated.
- [Compose apps](docs/compose-apps.md): persistent storage, self-healing, restart policy docs; [workspace](docs/workspace.md) infra layout.

## 0.15.0 - 2026-12-05

### Added

- `@timestate/module/health` (`@timestate/module/health`): public RPC **`health.<component>.ok`** and **`health.<component>.summary`** for Postgres, S3/MinIO, and Ollama; nested component layout (`ok/` / `summary/` files use the folder prefix).
- [Health](docs/health.md) guide; [Libraries](docs/libraries.md) module checklist and folder-prefix naming.

### Removed

- `@timestate/module-system` and `@timestate/module-ai` ( **`system.*`**, **`ai.health`** ).

### Changed

- Web `/api/rpc` mounts **`health`** only; Docker web image builds `module-health` (Ollama package before `packages-rpc` in the Dockerfile).
- Docs: [oRPC](docs/rpc.md), [AI](docs/ai.md), [Ollama](docs/ollama.md), [workspace](docs/workspace.md), [web-app](docs/web-app.md).

### Migration

- RPC: `system.ping` / `system.health` / `ai.health` → `health.db.ok`, `health.storage.ok`, `health.ai.ok`, and matching `.summary` procedures.
- Compose: copy `OLLAMA_BASE_URL` from [services/web/.env.example](src/infra/compose/services/web/.env.example) when using the `ollama` profile so `health.ai.*` works from the web container.

## 0.14.4 - 2026-12-05

### Added

- `AGENTS.md` for `module/system`, `module/ai`, and `feature/object-storage`; [Libraries](docs/libraries.md) separates packages, flat features, and nested business modules.

### Changed

- `@timestate/feature/object-storage`: `object-storage.client.ts` + `object-storage.types.ts` (same public API); guides updated in [rpc](docs/rpc.md), [ai](docs/ai.md), and [object-storage](docs/object-storage.md).

## 0.14.3 - 2026-12-05

### Added

- `AGENTS.md` at each `src/packages/*` package root for agents (purpose, file map, verify filter, doc links); [Libraries](docs/libraries.md) notes the pattern and [Ollama](docs/ollama.md) links to its package guide.

## 0.14.2 - 2026-12-05

### Changed

- All `src/packages/*` sources use **`<package>.<role>.ts`** naming ([Libraries](docs/libraries.md)); public `@timestate/packages/*` imports unchanged.

## 0.14.1 - 2026-12-05

### Added

- `@timestate/packages/ollama`: `listOllamaModels`, test model constants (`OLLAMA_TEST_CHAT_MODEL`, `OLLAMA_TEST_EMBED_MODEL`), and Ollama integration tests (tags, generate, embed) when `OLLAMA_INTEGRATION_URL` / default `:4006` is up.
- [Ollama](docs/ollama.md) / [AI](docs/ai.md): documented local smoke models `smollm2:135m-instruct-q4_0` and `embeddinggemma:300m` (pull inside `timestate-ollama`).

## 0.14.0 - 2026-12-05

### Added

- Compose **`timestate-ollama`** (profile `ollama`, host port `4006`) and [Ollama](docs/ollama.md) / [AI](docs/ai.md) guides.
- `@timestate/packages-ollama` (`@timestate/packages/ollama`): Ollama HTTP client and `pingOllama`.
- `@timestate/module-ai` (`@timestate/module/ai`): public RPC **`ai.health`** on `/api/rpc`; AI SDK streaming procedures planned under the same router.

### Changed

- Web RPC context includes `ollama` (`OLLAMA_BASE_URL`); Docker build adds `packages-ollama` and `module-ai`.

## 0.13.0 - 2026-12-05

### Added

- `@timestate/packages-queue` (`@timestate/packages/queue`): pg-boss client helpers, `pingQueue`, Postgres integration test, and [Queue](docs/queue.md) guide.
- Worker starts pg-boss on `DATABASE_URL` and includes the queue in `GET /health`.

### Changed

- Worker Docker build compiles `packages-queue`.

## 0.12.1 - 2026-12-05

### Changed

- `pnpm dev` runs Turbo only for `src/apps/*`; library scaffolds no longer define a `dev` script.

## 0.12.0 - 2026-12-05

### Added

- `@timestate/packages-rpc` (`@timestate/packages/rpc`): oRPC context, `publicProcedure` / `protectedProcedure`.
- `@timestate/module-system` (`@timestate/module/system`): layered `ping` and `health` routes (schema, repository, service, controller, route) and [oRPC](docs/rpc.md) guide.
- Web mounts **`/api/rpc`** (Node `RPCHandler`), DB/S3 context, and Compose `DATABASE_URL` / `S3_*` for the web service.

### Changed

- Web Docker image build includes `packages-rpc`, `feature-object-storage`, and `module-system`; web Compose waits on healthy MinIO.

## 0.11.0 - 2026-12-05

### Added

- `@timestate/packages-storage` (`@timestate/packages/storage`): S3/MinIO client, `s3ClientConfigSchema`, `pingS3`, and [Object storage](docs/object-storage.md).
- `@timestate/feature-object-storage` (`@timestate/feature/object-storage`): `createObjectStorageService` (put/get/list/delete, bucket ensure).
- Worker `S3_*` env, bucket ensure on startup, and `/health` S3 ping with Postgres.

### Changed

- Docs: `src/infra` is Compose/devops only; apps use `@timestate/feature/*` for storage helpers.
- Umbrella `@timestate/packages` / `@timestate/feature` exports and worker Dockerfile build chain for storage packages.

## 0.10.0 - 2026-12-05

### Added

- `@timestate/packages-db` (`@timestate/packages/db`): Drizzle schema, migrations, `databaseUrlSchema`, `createDb` / `pingDb` / `closeDb`, and [Database](docs/database.md) guide.
- Worker `DATABASE_URL` env and `/health` Postgres ping; Compose worker `.env.example` uses `timestate-postgres` hostname.

### Changed

- Umbrella `@timestate/packages` exports and deploy dependency on `packages-db`; app Dockerfiles build `packages-db` before apps.

## 0.9.0 - 2026-12-05

### Added

- Umbrella `dependencies` on `@timestate/packages` (and scaffolder support) so `pnpm deploy` and app Docker images include library runtime deps.
- pnpm 12 `allowBuilds` for esbuild and lefthook in [pnpm-workspace.yaml](pnpm-workspace.yaml).

### Changed

- Upgrade catalog and root tooling: TypeScript 7, Vitest 5, Zod 4, Pino 10, lefthook 2, Biome 2.6, Turbo 2.11, pnpm 12.26, `@types/node` 26; require **Node 26+**.
- Postgres Compose service to **19-alpine** (digest-pinned) with PG 18+ volume mount at `/var/lib/postgresql`.
- App Dockerfiles: **Node 26** base, pnpm 12, sequential package builds, and typed `exports` on shared packages.
- Shared tsconfig: `"types": ["node"]` for TypeScript 7.

## 0.8.0 - 2026-12-05

### Added

- `timestate-minio` Compose service on host ports **4004** (S3 API) and **4005** (console), with `MINIO_*` in compose `.env.example` and docs in [Local services](docs/local-services.md).

### Changed

- Biome disables `useLiteralKeys` for `load-app-env.test.ts` so bracket `process.env` access stays compatible with `noPropertyAccessFromIndexSignature`.

## 0.7.0 - 2026-12-05

### Added

- Umbrella workspace packages `@timestate/packages`, `@timestate/module`, `@timestate/feature`, and `@timestate/infra` with subpath `exports` for shared and library code.
- `pnpm new:package` registers subpaths on the matching umbrella for `module`, `feature`, and `infra` libraries.

### Changed

- Apps import shared tooling via `@timestate/packages/config`, `@timestate/packages/logger`, and `@timestate/packages/typescript-config/*` (depend on `"@timestate/packages": "workspace:*"`).
- Workspace build units use hyphenated names (e.g. `@timestate/packages-config`).

### Migration

- Replace `@timestate/config`, `@timestate/logger`, and `@timestate/typescript-config` imports with `@timestate/packages/*` subpaths.
- Use `@timestate/module/<name>`, `@timestate/feature/<name>`, and `@timestate/infra/<name>` for libraries under those trees (not bare `@timestate/<name>`).

## 0.6.0 - 2026-12-05

### Added

- `@timestate/logger` workspace package (Pino, `createLogger`, `logLevelSchema`) and [Logger](docs/logger.md) guide.
- Startup logging for Web and Worker; per-request logging on Worker HTTP handlers.
- Biome `noConsole` lint for `src/apps/*/src`.

### Changed

- Web and Worker depend on `@timestate/logger` instead of `console.log`; Worker env and Compose `.env.example` add `LOG_LEVEL`.

## 0.5.0 - 2026-12-05

### Added

- `timestate-postgres` on host port **4003** (`services/postgres/`, volume, healthcheck) and documented `POSTGRES_*` in compose `.env.example`.
- HTTP servers on Web/Worker `PORT` (`/` and `/health`) for long-running Compose stacks.

### Changed

- Compose apps use `restart: unless-stopped`, wait for healthy Postgres, and [full-stack `up -d`](docs/compose-apps.md) workflow.

## 0.4.0 - 2026-12-05

### Added

- Docker Compose project `timestate` with per-app folders under `src/infra/compose/services/` (`timestate-web` :4001, `timestate-worker` :4002), Dockerfiles, and [App containers](docs/compose-apps.md) guide.
- Worker `WORKER_MESSAGE` and shared `PORT` in Web/Worker Zod env; `.dockerignore` for image builds.

## 0.3.0 - 2026-12-05

### Added

- `@timestate/worker` example app under `src/apps/worker` (console hello world) and [Worker app](docs/worker.md) guide.

## 0.2.0 - 2026-12-05

### Changed

- Split environment configuration: Compose uses `src/infra/compose/.env` only (no Zod); each app uses its own `.env` and Zod schema.
- Moved `@timestate/config` to `src/packages/config` as `loadAppEnv()` helper; app schemas live in app packages (Web: `src/apps/timestate-web/src/env.ts`).
- Infra folder is Compose-only; updated docs and Cursor rules.

### Migration

- Replace `loadEnv()` from `@timestate/config` with per-app `env.ts` calling `loadAppEnv(schema, { rootDir })`.
- Copy `src/apps/timestate-web/.env.example` to `src/apps/timestate-web/.env` for local overrides; use `src/infra/compose/.env` for Docker separately.

## 0.1.0 - 2026-12-05

### Added

- Offline-first pnpm and Turborepo monorepo with Biome, strict TypeScript, Vitest, and `pnpm verify` local CI.
- Workspace layout under `src/{apps,packages,module,feature,infra}`, `@timestate/config` (Zod env), example Web app, and `pnpm new:package` scaffolder.
- Lefthook pre-commit and pre-push hooks, pnpm catalog, Node 22 pin, and editor settings with vendored JSON schemas.
- Project documentation in `docs/`, `AGENTS.md`, and Cursor rules pointing at the docs index.
- Repo semantic versioning: root `version`, `CHANGELOG.md`, `docs/versioning.md`, and `scripts/check-version.mjs` enforced in `pnpm verify`.
