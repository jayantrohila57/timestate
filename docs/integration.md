# Infrastructure integration

Timestate is an offline-first infrastructure foundation. Independent domain-owned procedures share the host's identity, action registry, permission policy, event bus and durable audit recorder.

| Area                                                | Status                                                                                  |
| --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Auth, user, role, session, admin composition        | Better Auth sessions and ten administrator operations.                                  |
| Files, folders, uploads, metadata, categories, tags | Separate owner-scoped APIs with private object storage.                                 |
| Notifications, activity, audit, stats               | Durable infrastructure APIs, bounded authenticated SSE and UTC analytics.               |
| Action, permission, audit, event contexts           | Shared app wiring; domain-owned registries and events.                                  |
| MCP                                                 | 62 eligible tools, cookie role restrictions and local OAuth PKCE with explicit consent. |

Verification snapshot: 67 REST operations / 338 responses, 341 OpenAPI examples, 62 MCP tools / 75 schema checks, 21/21 OAuth synthetic checks. See [Infrastructure capabilities](infrastructure-capabilities.md), [Timestate API](timestate-api.md), [MCP](mcp.md), and [Admin](admin.md).
