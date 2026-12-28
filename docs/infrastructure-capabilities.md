# Infrastructure capabilities

Timestate is an offline-first platform foundation with independent, owner-scoped infrastructure modules. The API host composes module procedures and shared authorization, audit and event services. The platform does not prescribe an application domain.

## Implemented capabilities

| Area                        | Capability                                                                                                                                                                                                      |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity and administration | Better Auth sessions; default user, viewer and admin roles; ten administrator operations for user management, role assignments, suspension and session revocation.                                              |
| Library (files and folders) | Durable owner-scoped records, immutable original bytes with SHA-256, server-generated storage keys, list/filter/paging, folder hierarchy and moves, rename, recoverable file deletion and authorized downloads. |
| Upload lifecycle            | Bounded JSON base64 transport, durable chunked upload sessions, progress, explicit cancellation and completion, idempotency, byte verification and lifecycle notifications.                                     |
| Metadata                    | Explicit read and retry, bounded asynchronous inspection of supported formats, conservative protected/partial/unsupported states.                                                                               |
| Taxonomy                    | Owner-scoped tags, fixed category keys, file assignments and list filters.                                                                                                                                      |
| Activity and audit          | Owner-scoped activity reads, privileged audit reads, safe outcomes and administrator before/after snapshots.                                                                                                    |
| Notifications               | Durable inbox, unread count, mark-one/all and bounded reconnectable authenticated SSE.                                                                                                                          |
| Statistics                  | Ten UTC-bucketed domains with zero-filled series, grouped counts and exact decimal byte totals.                                                                                                                 |
| Workspace                   | Session-guarded local web shell, folder and file lists, upload progress, download and typed API client foundation.                                                                                              |
| MCP                         | 62 authorized tools sharing the existing domain handlers; cookie and scoped OAuth authentication.                                                                                                               |

## Storage and ownership invariants

The maximum upload is 10 MiB raw bytes (14 MiB HTTP payload). Chunks are at most 512 KiB, with SHA-256 per chunk and optional final checksum. Upload offsets are sequential; repeated requests with a consistent idempotency key are safe. The server verifies assembled bytes before creating the private file. Completed or canceled sessions cannot accept additional chunks.

Every file, folder, tag assignment and upload belongs to the authenticated actor; administrator privileges do not bypass file ownership. File deletion is recoverable soft-delete. Folder deletion requires an empty active folder; moving a folder rejects self/descendant cycles. Original bytes and storage key are immutable. Staging-object garbage collection requires a separately agreed retention policy.

## Metadata and taxonomy

Supported forms are PDF, XLS, XLSX, CSV, TXT, JPEG, PNG, WebP, TIFF, BMP and GIF. The platform validates extension, MIME and byte signatures. Text requires valid UTF-8; encrypted XLSX (OLE/CFB) remains an unconfirmed protected candidate. PDF inspection is bounded, with scripting/eval disabled and conservative text-layer heuristics. Partial or unsupported inspection never invents values. Metadata is independent of the binary object ownership record.

Tags are case-insensitively unique per owner; deletion removes assignments. One predefined category is allowed per file, with explicit unset. Validate every referenced owner before writing associations.

## Activity, notifications and statistics

Activity and audit provide pagination and action/outcome/date filters over safe projected metadata. No document bytes or credentials are stored in outcomes. Administrative mutations record safe before/after data; exact diffs for other actions remain a follow-up.

Notifications are persisted with idempotent owner/event keys in the upload session transaction. Statistics use UTC hour/day/week/month buckets (366 maximum), zero-fill missing buckets and return exact byte totals as decimal strings. Owner scoping applies to all domains except privileged audit metrics. Auth metrics represent recorded session creation; category and metadata metrics describe current state, not a historical change log. Each metric endpoint belongs to its resource module: file, folder, upload, activity, notifications, auth, category, tag, metadata and audit. Each module owns its statistics repository SQL, service, RPC procedure, read action, browser contract and named query hook/caller. `@timestate/feature-metrics` provides only shared UTC bucketing, exact decimal totals and the common browser-safe wire schema. The API host composes Library-owned metrics under `library.stats` RPC and `/library/stats/*` REST; other metrics remain under `stats` and `/stats/*`. The former metric paths remain compatible through a transport rewrite. Statistics feed listing KPIs or dashboards rather than a standalone UI module; existing `stats` query-cache invalidation and MCP tool names remain stable.

## Verification snapshot

Local synthetic checks exercised 67 REST operations and 338 responses; 341 generated OpenAPI examples were validated. MCP exercised all 62 eligible tools and 75 input/output schema checks. The OAuth PKCE flow passed 27/27 synthetic assertions, including consent, scope filtering, wrong verifier/resource, invalid signature, signed wrong-audience/expired JWT and immediate rejection after session revocation. See [MCP](mcp.md) for the authentication contract. The Library namespace verification exercised all 34 Library operations through canonical REST, legacy REST, canonical RPC, legacy RPC and stable MCP tools (170 distinct transport operations), plus 23 contract and permission assertions. Scalar continues documenting 67 canonical REST operations. These counts concern tested infrastructure surfaces, not a production deployment or a percentage of a future application.

See [Integration](integration.md), [API](timestate-api.md), [Admin](admin.md), [Files](files.md), [Object storage](object-storage.md), and [Verification](verification.md).

## Client integration

Typed read contracts live in each domain’s `queries/` folder and mutation contracts in its `mutations/` folder, through the shared browser-only Query Kit. Read cache keys are scoped by API origin, actor, domain and display preferences; mutations deliver server messages, invalidate affected domains and optimistically update only safe cached record names with rollback. Route pages orchestrate calls and pass state/callbacks to reusable domain components. No new component library.
