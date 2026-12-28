# Timestate documentation

This directory is the source of truth for project conventions, decisions, and how each part works.

## Before making a change

1. Start here and read only the guides related to the request.
2. Check the code or configuration linked from those guides. If the docs are missing or disagree with the implementation, resolve the gap before proceeding. Ask the user when a necessary decision cannot be determined from the request or repository.
3. Before adding an app, library, feature, environment variable, or infrastructure service, or changing behavior or conventions, record the intended change in the relevant guide. Create and index a short page if the topic has no home. Typos, formatting fixes, and test-only changes that preserve behavior can skip this step.
4. After implementation, check that the relevant guides match the result.
5. Agent sessions should follow `.cursor/rules/timestate-*.mdc` (layering, envelope codes, MCP, auth roles, release) so docs and code stay aligned.

Keep each guide focused on one topic. Capture only what someone needs to understand, change, or verify it. Link to related guides and implementation instead of duplicating instructions.

## Table of contents

| If you need to…                                                     | Read                                                                                  |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Choose where code belongs or add a dependency                       | [Workspace](workspace.md)                                                             |
| Create an app                                                       | [Apps](apps.md), then [TypeScript](typescript.md) and [Verification](verification.md) |
| Plan or add UI locales (`@timestate/feature/intl`, future use-intl) | [Internationalization](i18n.md)                                                       |
| End-to-end app integration status                                   | [Integration](integration.md)                                                         |
| Run or change the Timestate API (`timestate-api`)                   | [Timestate API](timestate-api.md)                                                     |
| Run or change the web SPA (`@timestate/timestate-web`)              | [Web app](web-app.md)                                                                 |
| Run or change the central browser authentication SPA                | [Auth app](auth-app.md)                                                               |
| Run or change the admin console (`@timestate/timestate-console`)    | [Console app](console-app.md)                                                         |
| Shared UI tokens, COSS/Base UI and Shell Kit                        | [UI shell](ui-shell.md)                                                               |
| Add a runnable app (worker, UI, …)                                  | [Apps](apps.md), [Worker app](worker.md)                                              |
| Create a domain module, feature, or infrastructure library          | [Libraries](libraries.md)                                                             |
| Change aliases, TypeScript settings, or imports                     | [TypeScript](typescript.md)                                                           |
| Set up VS Code, format on save, or locate editor schemas            | [Editor](editor.md)                                                                   |
| Add or use environment variables                                    | [Environment](environment.md)                                                         |
| Use structured logging (Pino)                                       | [Logger](logger.md)                                                                   |
| Fastify HTTP server (`createFastifyServer`, listen env)             | [Fastify](fastify.md)                                                                 |
| Handle failures without throwing                                    | [Errors](errors.md)                                                                   |
| Action IDs and registry (`verb.resource`)                           | [Actions](actions.md)                                                                 |
| Authentication (Better Auth)                                        | [Auth](auth.md)                                                                       |
| Role-based permission checks (server-only)                          | [Permissions](permissions.md)                                                         |
| Domain events and in-process bus (`resource.verb`)                  | [Events](events.md)                                                                   |
| Auditable action log (`audit_log`)                                  | [Audit](audit.md)                                                                     |
| In-process realtime fan-out from events                             | [Realtime](realtime.md)                                                               |
| Postgres schema, migrations, Drizzle client                         | [Database](database.md)                                                               |
| Background jobs (pg-boss on Postgres)                               | [Queue](queue.md)                                                                     |
| AI via oRPC + AI SDK (Ollama backend)                               | [AI](ai.md), [Ollama](ollama.md)                                                      |
| Hashing, HMAC, checksums, secure tokens                             | [Crypto](crypto.md)                                                                   |
| Date, time, time zones, ISO timestamps                              | [Time](time.md)                                                                       |
| File detection, MIME, names, validation (no storage)                | [Files](files.md)                                                                     |
| S3 / MinIO client and object helpers                                | [Object storage](object-storage.md)                                                   |
| oRPC API (host app `/api/rpc`)                                      | [oRPC](rpc.md)                                                                        |
| MCP tools (host app `/api/mcp`)                                     | [MCP](mcp.md)                                                                         |
| Explore the API, MCP, and infrastructure data flows                 | [Infrastructure data flows](data-flows.md)                                            |
| RPC dependency health (`health.db.ok`, …)                           | [Health](health.md)                                                                   |
| Add or run a local service                                          | [Local services](local-services.md)                                                   |
| Build or run Web or Worker in Docker                                | [App containers](compose-apps.md)                                                     |
| Back up, verify, or restore Compose data                            | [Backups](backups.md)                                                                 |
| Run, test, build, or verify a change                                | [Verification](verification.md)                                                       |
| Commit changes, choose a version, or create a tag                   | [Semantic versioning](versioning.md)                                                  |
| Find AI and Cursor instructions                                     | [AGENTS.md](../AGENTS.md) and [Cursor rules](../.cursor/rules/)                       |

- [Dynamic URL presentation](url-presentation.md) — scoped navigation counts, badges and presentation overrides.

- [Local Font Kit](font-kit.md) — shared offline Instrument Sans and script fallbacks.

- [Infrastructure capabilities](infrastructure-capabilities.md) — platform contracts, verification snapshot and remaining work.

- [Administration API](admin.md) — admin-only users, roles, suspensions, sessions and audit.

- [Infrastructure integration](integration.md) — active infrastructure modules.

- [Explorer Kit](explorer-kit.md) — reusable client-side explorer layout, tree/navigation helpers and scoped interaction state.
